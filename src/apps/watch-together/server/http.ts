/** The room hub over HTTP: POST a request, GET a live stream of one room. */
import { PING_MS, type RoomFailure, type RoomRequest } from "../model/protocol";
import { createRoomHub, RoomError, TICK_MS, type RoomHub } from "./room-hub";

const STATUS = { missing: 404, forbidden: 403, full: 429, invalid: 400, unavailable: 503 } as const;
const MAX_BODY = 4_000;

/** One hub for the process, kept across reloads in development. */
function processHub(): RoomHub {
  const holder = globalThis as { watchTogetherHub?: RoomHub };

  if (!holder.watchTogetherHub) {
    const hub = createRoomHub();

    holder.watchTogetherHub = hub;
    setInterval(() => hub.tick(), TICK_MS).unref?.();
  }

  return holder.watchTogetherHub;
}

export function failure(error: unknown) {
  const known = error instanceof RoomError;

  if (!known) {
    console.error("Watch Together:", error);
  }

  const body: RoomFailure = known
    ? { error: error.message, code: error.code }
    : { error: "The room server couldn't do that.", code: "invalid" };

  return Response.json(body, { status: STATUS[body.code] });
}

export async function handleRoomRequest(request: Request) {
  try {
    const text = await request.text();
    let body: RoomRequest;

    try {
      body = JSON.parse(text.length > MAX_BODY ? "" : text) as RoomRequest;
    } catch {
      throw new RoomError("invalid", "Unreadable request.");
    }

    if (!body || typeof body !== "object") {
      throw new RoomError("invalid", "Unreadable request.");
    }

    return Response.json(processHub().handle(body));
  } catch (error) {
    return failure(error);
  }
}

export function handleRoomStream(request: Request) {
  const query = new URL(request.url).searchParams;
  const member = {
    roomId: query.get("room") ?? "",
    viewerId: query.get("viewer") ?? "",
    token: query.get("token") ?? "",
  };
  const encoder = new TextEncoder();
  let stop = () => {};

  try {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        const send = (event: string, data: unknown) =>
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        const unsubscribe = processHub().subscribe(member, (reply) => send("room", reply));
        const ping = setInterval(() => send("ping", { serverNow: Date.now() }), PING_MS);
        let open = true;

        stop = () => {
          if (open) {
            open = false;
            clearInterval(ping);
            unsubscribe();
          }
        };

        request.signal.addEventListener("abort", () => {
          stop();

          try {
            controller.close();
          } catch {
            // The stream was already closed.
          }
        });
      },
      cancel: () => stop(),
    });

    return new Response(body, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    return failure(error);
  }
}
