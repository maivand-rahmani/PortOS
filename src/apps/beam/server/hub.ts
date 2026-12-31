/** Every open pairing room, held in this process. A room takes exactly two devices. */
import { CODE_ALPHABET, CODE_LENGTH, type Member, type PollReply, type Signal, type SignalRequest } from "../model/protocol";

/** A room nobody has asked about for this long is gone. Long enough to go and send the link. */
export const ROOM_TTL_MS = 5 * 60_000;
const MAX_ROOMS = 500;
/** More wrong codes than this in a minute, from anyone, is someone guessing. */
export const MAX_MISSES = 300;
const MAX_WAITING_SIGNALS = 80;

type Seat = { token: string; inbox: Signal[] };
type Room = { touchedAt: number; seats: Seat[] };

export class HubError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 429,
    message: string,
  ) {
    super(message);
  }
}

const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(CODE_LENGTH)), (value) => CODE_ALPHABET[value % CODE_ALPHABET.length]).join("");

function cleanSignal(input: unknown): Signal {
  const signal = input as Partial<{ kind: string; sdp: unknown; candidate: RTCIceCandidateInit }> | null;

  if ((signal?.kind === "offer" || signal?.kind === "answer") && typeof signal.sdp === "string") {
    return { kind: signal.kind, sdp: signal.sdp };
  }

  if (signal?.kind === "candidate" && typeof signal.candidate === "object" && signal.candidate) {
    return { kind: "candidate", candidate: signal.candidate };
  }

  throw new HubError(400, "Unreadable request.");
}

export function createHub(now: () => number = Date.now) {
  const rooms = new Map<string, Room>();
  let misses = { since: 0, count: 0 };

  const sweep = () => {
    for (const [code, room] of rooms) {
      if (now() - room.touchedAt > ROOM_TTL_MS) {
        rooms.delete(code);
      }
    }
  };

  const seat = (): Seat => ({ token: crypto.randomUUID(), inbox: [] });

  function authorize({ code, token }: Member) {
    const room = rooms.get(code);
    const mine = room?.seats.findIndex((entry) => entry.token === token) ?? -1;

    if (!room || mine < 0) {
      throw new HubError(404, "This code has expired.");
    }

    room.touchedAt = now();

    return { room, mine: room.seats[mine], other: room.seats[1 - mine] };
  }

  return {
    handle(request: SignalRequest): Member | PollReply | Record<string, never> {
      sweep();

      switch (request.type) {
        case "open": {
          if (rooms.size >= MAX_ROOMS) {
            throw new HubError(429, "Too many devices are pairing right now. Try again in a minute.");
          }

          let code = randomCode();

          while (rooms.has(code)) {
            code = randomCode();
          }

          const host = seat();

          rooms.set(code, { touchedAt: now(), seats: [host] });

          return { code, token: host.token };
        }
        case "join": {
          if (now() - misses.since > 60_000) {
            misses = { since: now(), count: 0 };
          }

          if (misses.count >= MAX_MISSES) {
            throw new HubError(429, "Too many wrong codes. Try again in a minute.");
          }

          const room = typeof request.code === "string" ? rooms.get(request.code) : undefined;

          if (!room) {
            misses.count += 1;
            throw new HubError(404, "No device is waiting with that code.");
          }

          if (room.seats.length > 1) {
            throw new HubError(403, "That code is already in use.");
          }

          const guest = seat();

          room.seats.push(guest);
          room.touchedAt = now();

          return { code: request.code, token: guest.token };
        }
        case "send": {
          const { other } = authorize(request);
          const signal = cleanSignal(request.signal);

          if (other && other.inbox.length < MAX_WAITING_SIGNALS) {
            other.inbox.push(signal);
          }

          return {};
        }
        case "poll": {
          const { mine, other } = authorize(request);

          return { peer: Boolean(other), signals: mine.inbox.splice(0) };
        }
        case "close": {
          authorize(request);
          // What the other device hasn't fetched yet must still reach it, so only
          // an unanswered room is removed at once. The rest expire.
          const room = rooms.get(request.code)!;

          if (room.seats.length < 2) {
            rooms.delete(request.code);
          }

          return {};
        }
        default:
          throw new HubError(400, "Unknown request.");
      }
    },
  };
}
