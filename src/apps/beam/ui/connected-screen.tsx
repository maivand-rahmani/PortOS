"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent } from "react";

import { ArrowUp, FolderOpen, Paperclip, Upload } from "lucide-react";

import { files, IconButton, notify, useBackHandler } from "@portos/sdk";

import type { TransferItem } from "../model/transfer";

import { PortosPicker } from "./portos-picker";
import { FIELD } from "./styles";
import { TransferRow } from "./transfer-row";

type ConnectedScreenProps = {
  windowId: string;
  items: TransferItem[];
  /** False once the other device is gone: the history stays. */
  open: boolean;
  sendFiles: (list: Iterable<File>) => void;
  sendBlob: (blob: Blob, name: string) => void;
  sendText: (text: string) => void;
  cancel: (id: string) => void;
};

const ROUND = "h-9 w-9 shrink-0 pointer-coarse:h-11 pointer-coarse:w-11";

export function ConnectedScreen({ windowId, items, open, sendFiles, sendBlob, sendText, cancel }: ConnectedScreenProps) {
  const [text, setText] = useState("");
  const [picker, setPicker] = useState<{ id: string | null; name: string }[] | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const showPicker = picker !== null && open;

  useBackHandler(windowId, showPicker, () => setPicker(picker?.length ? picker.slice(0, -1) : null));

  // Follows the newest item, also while its picture loads and grows the list.
  useEffect(() => {
    const content = list.current?.firstElementChild;

    if (!content) {
      return;
    }

    const observer = new ResizeObserver(() => list.current?.scrollTo({ top: list.current.scrollHeight }));

    observer.observe(content);

    return () => observer.disconnect();
  }, [items.length]);

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (text.trim() && open) {
      sendText(text.trim());
      setText("");
    }
  };

  const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes("Files");

  const drop = (event: DragEvent) => {
    if (hasFiles(event)) {
      event.preventDefault();
      setDragging(false);

      if (open) {
        sendFiles(event.dataTransfer.files);
      }
    }
  };

  const paste = (event: ClipboardEvent) => {
    if (open && event.clipboardData.files.length) {
      event.preventDefault();
      sendFiles(event.clipboardData.files);
    }
  };

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col"
      onDragOver={(event) => {
        if (open && hasFiles(event)) {
          event.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={drop}
      onPaste={paste}
    >
      <div ref={list} className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {items.length ? (
          <ul className="flex flex-col gap-2" aria-live="polite">
            {items.map((item) => (
              <TransferRow key={item.id} item={item} onCancel={cancel} />
            ))}
          </ul>
        ) : (
          <button
            type="button"
            disabled={!open}
            onClick={() => input.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-mac-separator text-center text-mac-secondary hover:bg-mac-fill"
          >
            <Upload className="h-8 w-8 text-accent" aria-hidden="true" />
            <span className="text-[15px] font-semibold text-mac-label">Choose files to send</span>
            <span>Or drop them here, or paste. Both devices can send.</span>
          </button>
        )}
      </div>

      <form onSubmit={submit} className="flex items-center gap-1.5 border-t border-mac-separator px-2 py-2">
        <input
          ref={input}
          type="file"
          multiple
          hidden
          data-testid="beam-files"
          onChange={(event) => {
            sendFiles(event.target.files ?? []);
            event.target.value = "";
          }}
        />
        <IconButton type="button" label="Send files from this device" className={ROUND} disabled={!open} onClick={() => input.current?.click()}>
          <Paperclip className="h-4 w-4" aria-hidden="true" />
        </IconButton>
        <IconButton type="button" label="Send a file from PortOS" className={ROUND} disabled={!open} onClick={() => setPicker([])}>
          <FolderOpen className="h-4 w-4" aria-hidden="true" />
        </IconButton>
        <input
          className={FIELD}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={open ? "Text or link" : "Disconnected"}
          aria-label="Text or link to send"
          disabled={!open}
        />
        <IconButton type="submit" label="Send" className={ROUND} disabled={!open || !text.trim()}>
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </IconButton>
      </form>

      {showPicker ? (
        <PortosPicker
          path={picker}
          onPath={setPicker}
          onClose={() => setPicker(null)}
          onPick={(node) => {
            setPicker(null);
            files
              .readBlob(node.id)
              .then(({ blob }) => sendBlob(blob, node.name))
              .catch(() => notify({ title: "Beam", body: `Couldn’t read ${node.name}.`, level: "error", appId: "beam" }));
          }}
        />
      ) : null}

      {dragging ? (
        <div className="pointer-events-none absolute inset-2 grid place-items-center rounded-2xl border-2 border-dashed border-accent bg-mac-content/90 text-[15px] font-semibold">
          Drop to send
        </div>
      ) : null}
    </div>
  );
}
