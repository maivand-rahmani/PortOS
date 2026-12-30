/** The rules of a room. Pure: every function takes the time it happens at. */
import {
  GRACE_MS,
  OFFLINE_MS,
  START_LEAD_MS,
  type Clock,
  type HostCommand,
  type Intent,
  type RoomSnapshot,
  type VideoStatus,
} from "../model/protocol";
import { positionAt } from "../model/sync";

export const MAX_VIEWERS = 20;
/** Someone gone this long is dropped from the list. The host keeps their place. */
const FORGET_MS = 10 * 60_000;

export type Viewer = {
  id: string;
  token: string;
  name: string;
  ready: boolean;
  video: VideoStatus;
  /** When `video` last changed. */
  since: number;
  seenAt: number;
  synced: boolean;
  skipped: boolean;
};

export type Room = {
  id: string;
  version: number;
  videoId: string;
  hostId: string;
  intent: Intent;
  clock: Clock;
  viewers: Viewer[];
  /** Ids of those the room is paused for. */
  waitingFor: string[];
};

export function createViewer(id: string, token: string, name: string, now: number): Viewer {
  return { id, token, name, ready: false, video: "ok", since: now, seenAt: now, synced: false, skipped: false };
}

export function createRoom(id: string, videoId: string, host: Viewer): Room {
  return {
    id,
    version: 1,
    videoId,
    hostId: host.id,
    intent: "pause",
    clock: { position: 0, at: host.seenAt, running: false },
    viewers: [host],
    waitingFor: [],
  };
}

const isOnline = (viewer: Viewer, now: number) => now - viewer.seenAt < OFFLINE_MS;

/** Who holds up the room. Once it waits, it waits for anyone buffering, without a new grace period. */
function blockers(room: Room, now: number) {
  const grace = room.waitingFor.length ? 0 : GRACE_MS;

  return room.viewers.filter(
    (viewer) =>
      isOnline(viewer, now) &&
      viewer.ready &&
      viewer.synced &&
      !viewer.skipped &&
      viewer.video === "buffering" &&
      now - viewer.since >= grace,
  );
}

/** Stops or starts the clock to match what the host wants and who is ready. */
export function settle(room: Room, now: number): Room {
  const viewers = room.viewers.filter((viewer) => viewer.id === room.hostId || now - viewer.seenAt < FORGET_MS);
  const next = { ...room, viewers };

  if (next.intent === "pause") {
    return {
      ...next,
      waitingFor: [],
      clock: next.clock.running ? { position: positionAt(next.clock, now), at: now, running: false } : next.clock,
    };
  }

  const waiting = blockers(next, now);

  if (waiting.length) {
    // Go back to where the first of them stopped, so nobody misses anything.
    const stoppedAt = Math.min(...waiting.map((viewer) => viewer.since));

    return {
      ...next,
      waitingFor: waiting.map((viewer) => viewer.id),
      clock: next.clock.running
        ? { position: positionAt(next.clock, stoppedAt), at: now, running: false }
        : next.clock,
    };
  }

  return {
    ...next,
    waitingFor: [],
    clock: next.clock.running ? next.clock : { position: next.clock.position, at: now + START_LEAD_MS, running: true },
  };
}

function updateViewer(room: Room, id: string, change: (viewer: Viewer) => Viewer): Room {
  return { ...room, viewers: room.viewers.map((viewer) => (viewer.id === id ? change(viewer) : viewer)) };
}

/** A viewer arrives, or comes back after a reload or a lost connection. */
export function arrive(room: Room, viewer: Viewer, now: number): Room {
  const known = room.viewers.some((entry) => entry.id === viewer.id);
  const fresh = { ...viewer, ready: false, synced: false, skipped: false, video: "ok" as const, since: now, seenAt: now };

  return settle(
    known ? updateViewer(room, viewer.id, () => fresh) : { ...room, viewers: [...room.viewers, fresh] },
    now,
  );
}

export function report(room: Room, id: string, ready: boolean, video: VideoStatus, now: number): Room {
  const next = updateViewer(room, id, (viewer) => {
    // After a lost connection they catch up first, without holding up the others.
    const returned = !isOnline(viewer, now);
    const synced = ready && ((viewer.synced && !returned) || video === "ok");

    return {
      ...viewer,
      ready,
      video,
      synced,
      skipped: viewer.skipped && video !== "ok",
      since: viewer.video === video && !returned ? viewer.since : now,
      seenAt: now,
    };
  });

  return settle(next, now);
}

export function leave(room: Room, id: string, kind: "away" | "leave", now: number): Room {
  const gone = updateViewer(room, id, (viewer) => ({ ...viewer, ready: false, synced: false, seenAt: now - OFFLINE_MS }));
  // A host who closes the window stops the film. A reload doesn't.
  const intent = kind === "leave" && id === room.hostId ? "pause" : room.intent;

  return settle({ ...gone, intent }, now);
}

/** A new position starts everyone's grace period again. */
function restartGrace(viewers: Viewer[], now: number) {
  return viewers.map((viewer) => ({ ...viewer, since: now }));
}

export function control(room: Room, command: HostCommand, now: number): Room {
  const stopped = (position: number): Clock => ({ position: Math.max(0, position), at: now, running: false });

  switch (command.type) {
    case "play":
      return settle({ ...room, intent: "play" }, now);
    case "pause":
      return settle(
        { ...room, intent: "pause", clock: stopped(command.position ?? positionAt(room.clock, now)) },
        now,
      );
    case "seek":
      return settle(
        { ...room, waitingFor: [], clock: stopped(command.position), viewers: restartGrace(room.viewers, now) },
        now,
      );
    case "skip": {
      const viewers = room.viewers.map((viewer) =>
        room.waitingFor.includes(viewer.id) ? { ...viewer, skipped: true } : viewer,
      );

      return settle({ ...room, viewers, waitingFor: [] }, now);
    }
    case "load":
      return settle(
        {
          ...room,
          videoId: command.videoId,
          intent: "pause",
          clock: stopped(0),
          viewers: room.viewers.map((viewer) => ({
            ...viewer,
            video: "ok" as const,
            since: now,
            synced: false,
            skipped: false,
          })),
        },
        now,
      );
  }
}

/** What viewers see: no tokens and no timestamps that change on every heartbeat. */
export function toSnapshot(room: Room, now: number): RoomSnapshot {
  return {
    id: room.id,
    version: room.version,
    videoId: room.videoId,
    intent: room.intent,
    clock: room.clock,
    waitingFor: room.waitingFor,
    viewers: room.viewers.map((viewer) => ({
      id: viewer.id,
      name: viewer.name,
      isHost: viewer.id === room.hostId,
      ready: viewer.ready,
      video: viewer.video,
      online: isOnline(viewer, now),
      synced: viewer.synced,
      skipped: viewer.skipped,
    })),
  };
}
