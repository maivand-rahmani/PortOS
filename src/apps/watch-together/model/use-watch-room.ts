"use client";

/** The room this window is in, if any, and how to get into and out of one. */
import { useCallback, useEffect, useRef, useState } from "react";

import { addWindowCleanup, useAppRequest, useWindowState } from "../host";

import { parseRoomId } from "./invite";
import type { RoomReply, RoomSnapshot } from "./protocol";
import { createRoomClient, RoomRequestError, sendRoomRequest, type RoomClient } from "./room-client";
import { forgetRoom, readSession, rememberMembership } from "./session";
import type { Media } from "./media";

const message = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");

/** Holds a lock while this tab is a viewer. False when another tab already is that viewer. */
function claimViewer(key: string): Promise<(() => void) | null> {
  if (!navigator.locks) {
    return Promise.resolve(() => {});
  }

  return new Promise((resolve) => {
    void navigator.locks.request(`watch-together:${key}`, { ifAvailable: true }, (lock) => {
      if (!lock) {
        resolve(null);
        return undefined;
      }

      return new Promise<void>((release) => resolve(release));
    });
  });
}

export function useWatchRoom(windowId: string) {
  const [saved, patchWindow] = useWindowState<{ roomId: string }>(windowId);
  const [client, setClient] = useState<RoomClient | null>(null);
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [connected, setConnected] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<{ client: RoomClient; release: () => void } | null>(null);
  /** Goes up with every change of room, so that a slow join that lost the race is dropped. */
  const attempt = useRef(0);

  const drop = useCallback((leave: "leave" | null) => {
    attempt.current += 1;
    current.current?.client.close(leave);
    current.current?.release();
    current.current = null;
    setClient(null);
    setRoom(null);
    setConnected(true);
  }, []);

  const enter = useCallback(
    async (ticket: number, reply: RoomReply, name: string) => {
      const member = reply.member!;
      const release = (await claimViewer(`${member.roomId}:${member.viewerId}`)) ?? (() => {});

      await rememberMembership({ ...member, media: reply.room.media }, name).catch(() => {});

      if (ticket !== attempt.current) {
        release();
        return;
      }

      const next = createRoomClient(member, reply, {
        onRoom: setRoom,
        onConnection: setConnected,
        onEnded: (text) => {
          drop(null);
          setError(text);
          patchWindow({ roomId: undefined });
        },
      });

      current.current = { client: next, release };
      setClient(next);
      patchWindow({ roomId: member.roomId });
    },
    [drop, patchWindow],
  );

  const start = useCallback(
    async (work: (ticket: number) => Promise<void>) => {
      const ticket = attempt.current;

      setBusy(true);
      setError(null);

      try {
        await work(ticket);
      } catch (failure) {
        if (ticket === attempt.current) {
          setError(message(failure));

          if (failure instanceof RoomRequestError && failure.code === "missing") {
            patchWindow({ roomId: undefined });
          }
        }
      } finally {
        setBusy(false);
      }
    },
    [patchWindow],
  );

  const join = useCallback(
    (input: string, name = "") => {
      const roomId = parseRoomId(input);

      if (!roomId) {
        setError("That isn't a Watch Together invite link.");
        return;
      }

      if (current.current?.client.member.roomId === roomId) {
        return;
      }

      drop("leave");
      void start(async (ticket) => {
        const session = await readSession();
        let known = session.rooms.find((entry) => entry.roomId === roomId);
        // A second tab of this browser is a second viewer, not the same one twice.
        const free = known ? await claimViewer(`${roomId}:${known.viewerId}`) : null;

        free?.();
        known = free ? known : undefined;

        const reply = await sendRoomRequest({
          type: "join",
          roomId,
          name: name || session.name,
          viewerId: known?.viewerId,
          token: known?.token,
        }).catch(async (failure: unknown) => {
          if (failure instanceof RoomRequestError && failure.code === "missing") {
            await forgetRoom(roomId).catch(() => {});
          }

          throw failure;
        });

        await enter(ticket, reply, name);
      });
    },
    [drop, enter, start],
  );

  const create = useCallback(
    (media: Media, name: string) => {
      void start(async (ticket) => {
        const reply = await sendRoomRequest({ type: "create", media, name });

        await enter(ticket, reply, name);
      });
    },
    [enter, start],
  );

  const leave = useCallback(() => {
    drop("leave");
    patchWindow({ roomId: undefined });
  }, [drop, patchWindow]);

  // A restored window goes back to its room.
  const restored = useRef(saved.roomId);
  const joinRef = useRef(join);

  useEffect(() => {
    joinRef.current = join;
  });

  useEffect(() => {
    const roomId = restored.current;
    // Waits a tick so that an invite link, which arrives as a request, wins.
    const timer = window.setTimeout(() => {
      if (roomId && !current.current && attempt.current === 0) {
        joinRef.current(roomId);
      }
    });

    return () => window.clearTimeout(timer);
  }, []);

  useAppRequest<{ room?: string }>(windowId, true, (request) => {
    if (request.room) {
      join(request.room);
    }
  });

  // Closing the window ends this viewer's part in the room. Minimizing changes nothing.
  useEffect(() => addWindowCleanup(windowId, () => drop("leave")), [drop, windowId]);
  useEffect(() => () => drop(null), [drop]);

  return {
    client,
    room,
    connected,
    busy,
    error,
    isHost: Boolean(client && room?.viewers.some((viewer) => viewer.id === client.member.viewerId && viewer.isHost)),
    create,
    join,
    leave,
  };
}
