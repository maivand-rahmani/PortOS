/** Watch Together's rooms, served by PortOS itself. They live in this one process. */
import { handleRoomRequest, handleRoomStream } from "@/apps/watch-together/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** A serverless host runs many processes, so a room made in one is missing in the next. */
const unavailable = () =>
  Response.json(
    { error: "Watch Together rooms aren't set up on this site yet.", code: "unavailable" },
    { status: 503 },
  );

export const GET = (request: Request) => (process.env.VERCEL ? unavailable() : handleRoomStream(request));
export const POST = (request: Request) => (process.env.VERCEL ? unavailable() : handleRoomRequest(request));
