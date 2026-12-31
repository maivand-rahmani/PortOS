/** Every live room, held in this process, and who listens to each. */
import {
  MAX_MESSAGE_LENGTH,
  PING_MS,
  REACTIONS,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  type Membership,
  type RoomFailure,
  type RoomReply,
  type RoomRequest,
  type RoomSnapshot,
} from "../model/protocol";
import { cleanMedia, isMedia } from "../model/media";
import {
  addToQueue,
  arrive,
  control,
  createRoom,
  createViewer,
  leave,
  MAX_VIEWERS,
  removeFromQueue,
  rename,
  report,
  say,
  settle,
  toSnapshot,
  type Room,
} from "./rooms";

/** A room nobody has spoken to for this long is deleted. */
const ROOM_TTL_MS = 6 * 60 * 60_000;
const MAX_ROOMS = 500;

export type RoomListener = (reply: RoomReply) => void;

type Entry = { room: Room; touchedAt: number; listeners: Set<RoomListener>; published: string };

export class RoomError extends Error {
  constructor(
    readonly code: RoomFailure["code"],
    message: string,
  ) {
    super(message);
  }
}

const randomId = (length: number) => crypto.randomUUID().replaceAll("-", "").slice(0, length);

/** A code short enough to read out or type on a phone. */
const roomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(ROOM_CODE_LENGTH)), (byte) => ROOM_CODE_ALPHABET[byte % ROOM_CODE_ALPHABET.length]).join("");

const cleanName = (name: unknown, fallback: string) =>
  (typeof name === "string" ? name.trim().slice(0, 24) : "") || fallback;

const fingerprint = (snapshot: RoomSnapshot) => JSON.stringify({ ...snapshot, version: 0 });

export function createRoomHub(now: () => number = Date.now) {
  const rooms = new Map<string, Entry>();

  function find(roomId: unknown): Entry {
    const entry = typeof roomId === "string" ? rooms.get(roomId) : undefined;

    if (!entry) {
      throw new RoomError("missing", "This room has ended.");
    }

    return entry;
  }

  function authorize({ roomId, viewerId, token }: Membership): Entry {
    const entry = find(roomId);

    if (!entry.room.viewers.some((viewer) => viewer.id === viewerId && viewer.token === token)) {
      throw new RoomError("forbidden", "You're no longer in this room. Join it again.");
    }

    return entry;
  }

  /** Stores the new state and tells listeners, but only when something they see changed. */
  function commit(entry: Entry, room: Room): RoomReply {
    const at = now();
    const print = fingerprint(toSnapshot(room, at));
    const changed = print !== entry.published;

    entry.room = changed ? { ...room, version: entry.room.version + 1 } : room;
    entry.touchedAt = at;
    entry.published = print;

    const reply = { room: toSnapshot(entry.room, at), serverNow: at };

    if (changed) {
      entry.listeners.forEach((listener) => listener(reply));
    }

    return reply;
  }

  function handle(request: RoomRequest): RoomReply {
    const at = now();

    switch (request.type) {
      case "create": {
        if (!isMedia(request.media)) {
          throw new RoomError("invalid", "That isn't something Couch can play.");
        }

        if (rooms.size >= MAX_ROOMS) {
          throw new RoomError("full", "Too many rooms are open right now. Try again later.");
        }

        const host = createViewer(randomId(10), randomId(32), cleanName(request.name, "Host"), at);
        let code = roomCode();

        while (rooms.has(code)) {
          code = roomCode();
        }

        const room = createRoom(code, cleanMedia(request.media), host);

        rooms.set(room.id, { room, touchedAt: at, listeners: new Set(), published: fingerprint(toSnapshot(room, at)) });

        return { room: toSnapshot(room, at), serverNow: at, member: { roomId: room.id, viewerId: host.id, token: host.token } };
      }
      case "join": {
        const entry = find(request.roomId);
        const returning = entry.room.viewers.find(
          (viewer) => viewer.id === request.viewerId && viewer.token === request.token,
        );

        if (!returning && entry.room.viewers.length >= MAX_VIEWERS) {
          throw new RoomError("full", "This room is full.");
        }

        const viewer =
          returning ??
          createViewer(randomId(10), randomId(32), cleanName(request.name, `Guest ${entry.room.viewers.length}`), at);
        const reply = commit(entry, arrive(entry.room, viewer, at));

        return { ...reply, member: { roomId: entry.room.id, viewerId: viewer.id, token: viewer.token } };
      }
      case "status": {
        const entry = authorize(request);

        if (!["ok", "buffering", "blocked"].includes(request.video)) {
          throw new RoomError("invalid", "Unknown video status.");
        }

        return commit(
          entry,
          report(entry.room, request.viewerId, request.ready === true, request.video, at, request.away === true),
        );
      }
      case "control": {
        const entry = authorize(request);
        const { command } = request;

        const isHost = request.viewerId === entry.room.hostId;

        if (!isHost && (!entry.room.sharedControl || command?.type === "share")) {
          throw new RoomError("forbidden", "Only the host controls playback.");
        }

        const badPosition =
          (command.type === "seek" || (command.type === "pause" && command.position !== undefined)) &&
          !Number.isFinite(command.position);

        if (!["play", "pause", "seek", "skip", "load", "next", "share"].includes(command.type) || badPosition) {
          throw new RoomError("invalid", "Unknown command.");
        }

        if (command.type === "load" && !isMedia(command.media)) {
          throw new RoomError("invalid", "That isn't something Couch can play.");
        }

        const clean = command.type === "load" ? { ...command, media: cleanMedia(command.media) } : command;

        return commit(entry, control(entry.room, clean, at));
      }
      case "say": {
        const entry = authorize(request);
        const text = typeof request.text === "string" ? request.text.trim().slice(0, MAX_MESSAGE_LENGTH) : "";
        const reaction = request.kind === "reaction";

        if (!text || (reaction && !(REACTIONS as readonly string[]).includes(text))) {
          throw new RoomError("invalid", "Nothing to say.");
        }

        return commit(entry, say(entry.room, request.viewerId, reaction ? "reaction" : "text", text, at));
      }
      case "queue": {
        const entry = authorize(request);
        let next = entry.room;

        if (request.add !== undefined) {
          if (!isMedia(request.add)) {
            throw new RoomError("invalid", "That isn't something Couch can play.");
          }

          next = addToQueue(next, request.viewerId, cleanMedia(request.add));
        }

        if (typeof request.remove === "number") {
          next = removeFromQueue(next, request.viewerId, request.remove);
        }

        return commit(entry, next);
      }
      case "rename": {
        const entry = authorize(request);
        const current = entry.room.viewers.find((viewer) => viewer.id === request.viewerId)!.name;

        return commit(entry, rename(entry.room, request.viewerId, cleanName(request.name, current)));
      }
      case "leave": {
        const entry = authorize(request);

        return commit(entry, leave(entry.room, request.viewerId, request.kind, at));
      }
      default:
        throw new RoomError("invalid", "Unknown request.");
    }
  }

  return {
    handle,

    /** Sends the room now and every time it changes. Returns how to stop. */
    subscribe(member: Membership, listener: RoomListener) {
      const entry = authorize(member);

      entry.listeners.add(listener);
      listener({ room: toSnapshot(entry.room, now()), serverNow: now() });

      return () => void entry.listeners.delete(listener);
    },

    /** Applies what time alone changes: the end of a grace period, a lost connection. */
    tick() {
      const at = now();

      for (const [id, entry] of rooms) {
        if (at - entry.touchedAt > ROOM_TTL_MS) {
          rooms.delete(id);
          continue;
        }

        const { touchedAt } = entry;

        commit(entry, settle(entry.room, at));
        entry.touchedAt = touchedAt;
      }
    },
  };
}

export type RoomHub = ReturnType<typeof createRoomHub>;

export const TICK_MS = 250;
export { PING_MS };
