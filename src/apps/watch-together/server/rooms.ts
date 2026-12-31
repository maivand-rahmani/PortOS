/** The rules of a room. Pure: every function takes the time it happens at. */
import {
  GRACE_MS,
  MAX_QUEUE,
  OFFLINE_MS,
  START_LEAD_MS,
  type ChatMessage,
  type Clock,
  type HostCommand,
  type Intent,
  type QueueItem,
  type RoomSnapshot,
  type VideoStatus,
} from "../model/protocol";
import type { Media } from "../model/media";
import { positionAt } from "../model/sync";

export const MAX_VIEWERS = 20;
const KEPT_MESSAGES = 40;
/** At most this many messages from one person within the window. */
const CHATTY_LIMIT = 6;
const CHATTY_WINDOW_MS = 5000;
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
  away: boolean;
  /** When their latest messages were sent. */
  saidAt: number[];
};

export type Room = {
  id: string;
  version: number;
  media: Media;
  playback: number;
  hostId: string;
  intent: Intent;
  clock: Clock;
  viewers: Viewer[];
  /** Ids of those the room is paused for. */
  waitingFor: string[];
  sharedControl: boolean;
  queue: QueueItem[];
  messages: ChatMessage[];
  /** Numbers messages and queued videos. */
  lastId: number;
};

export function createViewer(id: string, token: string, name: string, now: number): Viewer {
  return { id, token, name, ready: false, video: "ok", since: now, seenAt: now, synced: false, skipped: false, away: false, saidAt: [] };
}

export function createRoom(id: string, media: Media, host: Viewer): Room {
  return {
    id,
    version: 1,
    media,
    playback: 1,
    hostId: host.id,
    intent: "pause",
    clock: { position: 0, at: host.seenAt, running: false },
    viewers: [host],
    waitingFor: [],
    sharedControl: false,
    queue: [],
    messages: [],
    lastId: 0,
  };
}

/** Adds a line to the chat. */
function post(room: Room, kind: ChatMessage["kind"], viewerId: string, text: string): Room {
  const id = room.lastId + 1;
  const name = room.viewers.find((viewer) => viewer.id === viewerId)?.name ?? "";

  return { ...room, lastId: id, messages: [...room.messages, { id, kind, viewerId, name, text }].slice(-KEPT_MESSAGES) };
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
      !viewer.away &&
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
  const fresh = { ...viewer, ready: false, synced: false, skipped: false, away: false, video: "ok" as const, since: now, seenAt: now };
  const next = known
    ? updateViewer(room, viewer.id, () => fresh)
    : post({ ...room, viewers: [...room.viewers, fresh] }, "notice", viewer.id, "joined");

  return settle(next, now);
}

export function report(room: Room, id: string, ready: boolean, video: VideoStatus, now: number, away = false): Room {
  const next = updateViewer(room, id, (viewer) => {
    // After a lost connection they catch up first, without holding up the others.
    const returned = !isOnline(viewer, now) || (viewer.away && !away);
    const synced = ready && ((viewer.synced && !returned) || video === "ok");

    return {
      ...viewer,
      ready,
      video,
      synced,
      away,
      skipped: viewer.skipped && video !== "ok",
      since: viewer.video === video && !returned ? viewer.since : now,
      seenAt: now,
    };
  });

  return settle(next, now);
}

export function leave(room: Room, id: string, kind: "away" | "leave", now: number): Room {
  const gone = updateViewer(room, id, (viewer) => ({ ...viewer, ready: false, synced: false, seenAt: now - OFFLINE_MS }));
  const said = kind === "leave" ? post(gone, "notice", id, "left") : gone;
  // A host who closes the window stops the film. A reload doesn't.
  const intent = kind === "leave" && id === room.hostId ? "pause" : room.intent;

  return settle({ ...said, intent }, now);
}

/** A new position starts everyone's grace period again. */
function restartGrace(viewers: Viewer[], now: number) {
  return viewers.map((viewer) => ({ ...viewer, since: now }));
}

/** Puts another video on. Everyone loads it before the room waits for them again. */
function changeVideo(room: Room, media: Media, intent: Intent, now: number): Room {
  return settle(
    {
      ...room,
      media,
      playback: room.playback + 1,
      intent,
      waitingFor: [],
      clock: { position: 0, at: now, running: false },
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
      return changeVideo(room, command.media, "pause", now);
    case "next": {
      const item = command.itemId === undefined ? room.queue[0] : room.queue.find((entry) => entry.id === command.itemId);

      if (!item || (command.after !== undefined && command.after !== room.playback)) {
        return room;
      }

      return changeVideo({ ...room, queue: room.queue.filter((entry) => entry !== item) }, item.media, "play", now);
    }
    case "share":
      return settle({ ...room, sharedControl: command.on }, now);
  }
}

/** Says something in the chat. Someone who floods it is ignored for a moment. */
export function say(room: Room, id: string, kind: "text" | "reaction", text: string, now: number): Room {
  const viewer = room.viewers.find((entry) => entry.id === id);
  const recent = viewer?.saidAt.filter((at) => now - at < CHATTY_WINDOW_MS) ?? [];

  if (!viewer || recent.length >= CHATTY_LIMIT) {
    return room;
  }

  return post(
    updateViewer(room, id, (entry) => ({ ...entry, saidAt: [...recent, now], seenAt: now })),
    kind,
    id,
    text,
  );
}

export function addToQueue(room: Room, viewerId: string, media: Media): Room {
  if (room.queue.length >= MAX_QUEUE) {
    return room;
  }

  const id = room.lastId + 1;
  const addedBy = room.viewers.find((viewer) => viewer.id === viewerId)?.name ?? "";

  return { ...room, lastId: id, queue: [...room.queue, { id, media, viewerId, addedBy }] };
}

/** The one who added it can take it back, and so can anyone who controls playback. */
export function removeFromQueue(room: Room, viewerId: string, itemId: number): Room {
  const controls = viewerId === room.hostId || room.sharedControl;

  return { ...room, queue: room.queue.filter((item) => item.id !== itemId || !(controls || item.viewerId === viewerId)) };
}

/** What they already said, and that they joined, goes by the new name too. */
export function rename(room: Room, id: string, name: string): Room {
  const messages = room.messages.map((message) => (message.viewerId === id ? { ...message, name } : message));

  const queue = room.queue.map((item) => (item.viewerId === id ? { ...item, addedBy: name } : item));

  return updateViewer({ ...room, messages, queue }, id, (viewer) => ({ ...viewer, name }));
}

/** What viewers see: no tokens and no timestamps that change on every heartbeat. */
export function toSnapshot(room: Room, now: number): RoomSnapshot {
  return {
    id: room.id,
    version: room.version,
    media: room.media,
    playback: room.playback,
    intent: room.intent,
    clock: room.clock,
    waitingFor: room.waitingFor,
    sharedControl: room.sharedControl,
    queue: room.queue,
    messages: room.messages,
    viewers: room.viewers.map((viewer) => ({
      id: viewer.id,
      name: viewer.name,
      isHost: viewer.id === room.hostId,
      ready: viewer.ready,
      video: viewer.video,
      online: isOnline(viewer, now),
      synced: viewer.synced,
      skipped: viewer.skipped,
      away: viewer.away,
    })),
  };
}
