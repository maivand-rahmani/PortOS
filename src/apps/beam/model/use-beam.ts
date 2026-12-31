"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { files, notify } from "@portos/sdk";

import { connect } from "./connection";
import { createTransfer, isUnfinished, type Transfer, type TransferItem, type Wire } from "./transfer";

export type Phase = "starting" | "waiting" | "connecting" | "connected" | "ended";

type State = { phase: Phase; code: string | null; problem: string | null; items: TransferItem[] };

const START: State = { phase: "starting", code: null, problem: null, items: [] };
const HIGH_WATER = 1024 * 1024;

function wireOf(channel: RTCDataChannel, maxMessageSize: number): Wire {
  channel.bufferedAmountLowThreshold = HIGH_WATER / 2;

  return {
    maxMessageSize,
    // One call takes both; its typings list them apart.
    send: (data) => channel.send(data as ArrayBuffer),
    drain: () =>
      channel.bufferedAmount <= HIGH_WATER
        ? Promise.resolve()
        : new Promise((resolve) => {
            const resume = () => {
              channel.removeEventListener("bufferedamountlow", resume);
              channel.removeEventListener("close", resume);
              resolve();
            };

            channel.addEventListener("bufferedamountlow", resume);
            channel.addEventListener("close", resume);
          }),
  };
}

async function saveToDownloads(name: string, blob: Blob) {
  const folder = await files.ensureDirectory("/Downloads");
  const node = await files.importFile(folder.id, name, blob, "rename");

  notify({ title: "Beam", body: `${node.name} is in Downloads.`, level: "success", appId: "beam" });

  return node.id;
}

export function useBeam() {
  const [state, setState] = useState<State>(START);
  const session = useRef<{ close: () => void } | null>(null);
  const transfer = useRef<Transfer | null>(null);

  /** Drops whatever is going on and pairs again: showing a code, or joining `code`. */
  const start = useCallback((code: string | null = null) => {
    session.current?.close();

    let live = true;
    const update = (next: (current: State) => Partial<State>) => {
      if (live) {
        setState((current) => ({ ...current, ...next(current) }));
      }
    };

    update(() => ({ ...START, phase: code ? "connecting" : "starting" }));

    const connection = connect(code, {
      onCode: (mine) => update(() => ({ phase: "waiting", code: mine })),
      onConnecting: () => update(() => ({ phase: "connecting" })),
      onOpen: (channel, maxMessageSize) => {
        transfer.current = createTransfer(wireOf(channel, maxMessageSize), {
          onItem: (item) => update((current) => ({ items: [...current.items, item] })),
          onChange: (id, change) =>
            update((current) => ({
              items: current.items.map((item) =>
                // A finished or stopped item stays that way, whatever is still in flight.
                item.id === id && (isUnfinished(item) || !change.status) ? ({ ...item, ...change } as TransferItem) : item,
              ),
            })),
          save: saveToDownloads,
        });
        update(() => ({ phase: "connected" }));
      },
      onMessage: (data) => transfer.current?.receive(data),
      onClose: (problem) => {
        transfer.current?.close();
        transfer.current = null;
        update((current) => ({
          phase: "ended",
          problem,
          items: current.items.map((item) =>
            isUnfinished(item) ? { ...item, status: "failed", problem: "The connection closed." } : item,
          ),
        }));
      },
    });

    session.current = {
      close: () => {
        live = false;
        connection.close();
      },
    };
  }, []);

  useEffect(() => {
    // Not at once: a request to join a code may arrive with the window.
    const timer = setTimeout(() => {
      if (!session.current) {
        start();
      }
    });

    return () => {
      clearTimeout(timer);
      session.current?.close();
      session.current = null;
    };
  }, [start]);

  return {
    ...state,
    start,
    sendFiles: useCallback((list: Iterable<File>) => {
      for (const file of list) {
        transfer.current?.sendFile(file, file.name);
      }
    }, []),
    sendBlob: useCallback((blob: Blob, name: string) => transfer.current?.sendFile(blob, name), []),
    sendText: useCallback((text: string) => transfer.current?.sendText(text), []),
    cancel: useCallback((id: string) => transfer.current?.cancel(id), []),
  };
}
