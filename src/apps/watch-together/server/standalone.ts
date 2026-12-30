/**
 * The room server on its own, for when PortOS is hosted somewhere that can't hold rooms.
 * `npm run rooms`, with WATCH_ALLOWED_ORIGINS set to the address PortOS is served from.
 */
import { createServer } from "node:http";
import { Readable } from "node:stream";

import { API_PATH } from "../model/protocol";
import { handleRoomRequest, handleRoomStream } from "./http";

const port = Number(process.env.PORT ?? 4100);
const allowed = (process.env.WATCH_ALLOWED_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""));

createServer(async (incoming, outgoing) => {
  const url = new URL(incoming.url ?? "/", "http://localhost");
  const origin = incoming.headers.origin;

  if (url.pathname === "/health") {
    outgoing.writeHead(200).end("ok");
    return;
  }

  if (url.pathname !== API_PATH) {
    outgoing.writeHead(404).end();
    return;
  }

  if (origin && !allowed.includes(origin)) {
    outgoing.writeHead(403).end();
    return;
  }

  if (origin) {
    outgoing.setHeader("Access-Control-Allow-Origin", origin);
    outgoing.setHeader("Vary", "Origin");
  }

  if (incoming.method === "OPTIONS") {
    outgoing.writeHead(204, { "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type" }).end();
    return;
  }

  const aborter = new AbortController();

  outgoing.on("close", () => aborter.abort());

  const chunks: Buffer[] = [];
  let size = 0;

  if (incoming.method === "POST") {
    for await (const chunk of incoming) {
      size += (chunk as Buffer).length;

      if (size > 10_000) {
        outgoing.writeHead(413).end();
        return;
      }

      chunks.push(chunk as Buffer);
    }
  }

  const request = new Request(url, {
    method: incoming.method,
    body: incoming.method === "POST" ? Buffer.concat(chunks) : undefined,
    signal: aborter.signal,
  });
  const response = incoming.method === "POST" ? await handleRoomRequest(request) : handleRoomStream(request);

  outgoing.writeHead(response.status, Object.fromEntries(response.headers));

  if (response.body) {
    Readable.fromWeb(response.body as import("node:stream/web").ReadableStream)
      .on("error", () => outgoing.end())
      .pipe(outgoing);
  } else {
    outgoing.end();
  }
}).listen(port, () => {
  console.log(`Watch Together rooms on port ${port}, for ${allowed.join(", ")}`);
});
