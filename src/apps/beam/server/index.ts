/** Served at /api/apps/beam. Pairing rooms live in this one process. */
import { defineAppServer } from "@portos/sdk/server";

import type { SignalRequest } from "../model/protocol";
import { createHub, HubError } from "./hub";

const MAX_BODY = 20_000;

/** One hub for the process, kept across reloads in development. */
const holder = globalThis as { beamHub?: ReturnType<typeof createHub> };
const hub = () => (holder.beamHub ??= createHub());

const fail = (status: number, error: string) => Response.json({ error }, { status });

export default defineAppServer({
  needsLongLivedHost: true,
  async POST(request) {
    const text = await request.text();
    let body: SignalRequest;

    try {
      body = JSON.parse(text.length > MAX_BODY ? "" : text) as SignalRequest;
    } catch {
      return fail(400, "Unreadable request.");
    }

    try {
      return Response.json(hub().handle(body ?? ({} as SignalRequest)));
    } catch (error) {
      if (error instanceof HubError) {
        return fail(error.status, error.message);
      }

      console.error("Beam:", error);

      return fail(500, "The pairing server couldn't do that.");
    }
  },
});
