/** One viewer's line to a room: a live stream in, requests out. */
import {
  API_PATH,
  PING_MS,
  type HostCommand,
  type Membership,
  type RoomFailure,
  type RoomReply,
  type RoomRequest,
  type RoomSnapshot,
  type VideoStatus,
} from "./protocol";
import type { Media } from "./media";

/** Set when the rooms run apart from the site. Empty means PortOS serves them itself. */
const SERVER = process.env.NEXT_PUBLIC_WATCH_SERVER ?? "";
const REQUEST_TIMEOUT_MS = 10_000;

export class RoomRequestError extends Error {
  constructor(
    readonly code: RoomFailure["code"] | "network",
    message: string,
  ) {
    super(message);
  }
}

export async function sendRoomRequest(request: RoomRequest, keepalive = false): Promise<RoomReply> {
  let response: Response;

  try {
    response = await fetch(`${SERVER}${API_PATH}`, {
      method: "POST",
      // Plain text keeps a request to another server a "simple" one, with no preflight.
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(request),
      keepalive,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new RoomRequestError("network", "Can't reach the room server.");
  }

  const body = (await response.json().catch(() => null)) as RoomReply | RoomFailure | null;

  if (!response.ok || !body || "error" in body) {
    const failed = body && "error" in body ? body : null;

    throw new RoomRequestError(failed?.code ?? "network", failed?.error ?? "Can't reach the room server.");
  }

  return body;
}

type Handlers = {
  onRoom: (room: RoomSnapshot) => void;
  onConnection: (connected: boolean) => void;
  /** The room is over, or no longer has a place for this viewer. */
  onEnded: (message: string) => void;
};

export type RoomClient = ReturnType<typeof createRoomClient>;

export function createRoomClient(member: Membership, first: RoomReply, handlers: Handlers) {
  let closed = false;
  let source: EventSource | null = null;
  let retry = 0;
  let version = 0;
  let offset = first.serverNow - Date.now();
  let bestRoundTrip = Number.POSITIVE_INFINITY;
  let status: { ready: boolean; video: VideoStatus; away: boolean } = { ready: false, video: "ok", away: false };
  let sending = false;
  let dirty = false;
  let sentAt = 0;

  const accept = (reply: RoomReply) => {
    // A slow reply can arrive after a newer one from the stream.
    if (!closed && reply.room.version >= version) {
      version = reply.room.version;
      handlers.onRoom(reply.room);
    }
  };

  const request = async (body: RoomRequest) => {
    const started = Date.now();
    const reply = await sendRoomRequest(body);
    const roundTrip = Date.now() - started;

    // The quickest round trip gives the best guess at the server's clock.
    if (roundTrip <= bestRoundTrip * 1.2) {
      bestRoundTrip = Math.min(bestRoundTrip, roundTrip);
      offset = reply.serverNow - (started + roundTrip / 2);
    }

    accept(reply);
  };

  const ended = (error: unknown) => {
    if (!closed && error instanceof RoomRequestError && (error.code === "missing" || error.code === "forbidden")) {
      close(null);
      handlers.onEnded(error.message);
    }
  };

  const sendStatus = async () => {
    if (sending) {
      dirty = true;
      return;
    }

    sending = true;

    do {
      dirty = false;
      sentAt = Date.now();

      try {
        await request({ type: "status", ...member, ...status });
        handlers.onConnection(true);
      } catch (error) {
        handlers.onConnection(false);
        ended(error);
      }
    } while (dirty && !closed);

    sending = false;
  };

  const connect = () => {
    const query = new URLSearchParams({ room: member.roomId, viewer: member.viewerId, token: member.token });

    source = new EventSource(`${SERVER}${API_PATH}?${query}`);
    source.addEventListener("open", () => {
      handlers.onConnection(true);
      void sendStatus();
    });
    source.addEventListener("room", (event) => accept(JSON.parse(event.data) as RoomReply));
    // Answering the server's ping still works in a background tab, where timers are slowed.
    source.addEventListener("ping", () => {
      if (Date.now() - sentAt > PING_MS / 2) {
        void sendStatus();
      }
    });
    source.addEventListener("error", () => {
      handlers.onConnection(false);

      // The browser reconnects by itself unless the server refused the stream.
      if (!closed && source?.readyState === EventSource.CLOSED) {
        void sendStatus();
        retry = window.setTimeout(connect, PING_MS);
      }
    });
  };

  const onPageHide = () => {
    void sendRoomRequest({ type: "leave", kind: "away", ...member }, true).catch(() => {});
  };

  const close = (leave: "leave" | null) => {
    if (closed) {
      return;
    }

    closed = true;
    window.clearTimeout(retry);
    window.removeEventListener("pagehide", onPageHide);
    document.removeEventListener("visibilitychange", onVisible);
    source?.close();

    if (leave) {
      void sendRoomRequest({ type: "leave", kind: leave, ...member }, true).catch(() => {});
    }
  };

  // A phone that wakes up may have lost its stream without noticing: check right away.
  const onVisible = () => {
    if (!document.hidden && !closed) {
      if (source?.readyState === EventSource.CLOSED) {
        window.clearTimeout(retry);
        connect();
      }

      void sendStatus();
    }
  };

  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("pagehide", onPageHide);
  accept(first);
  connect();

  /** Sends something the viewer did, and ends the session if the room no longer has them. */
  const act = async (body: RoomRequest) => {
    try {
      await request(body);
    } catch (error) {
      ended(error);
      throw error;
    }
  };

  return {
    member,
    close,
    serverNow: () => Date.now() + offset,
    report(ready: boolean, video: VideoStatus, away: boolean) {
      if (ready !== status.ready || video !== status.video || away !== status.away) {
        status = { ready, video, away };
        void sendStatus();
      }
    },
    control: (command: HostCommand) => act({ type: "control", ...member, command }),
    say: (kind: "text" | "reaction", text: string) => act({ type: "say", ...member, kind, text }),
    queue: (change: { add?: Media; remove?: number }) => act({ type: "queue", ...member, ...change }),
    rename: (name: string) => act({ type: "rename", ...member, name }),
  };
}
