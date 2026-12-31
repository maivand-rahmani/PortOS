/** Served at /api/apps/watch-together. Rooms live in this one process. */
import type { AppServer } from "@/entities/app-server";

import { handleRoomRequest, handleRoomStream } from "./http";

const server: AppServer = {
  needsLongLivedHost: true,
  GET: (request) => handleRoomStream(request),
  POST: (request) => handleRoomRequest(request),
};

export default server;
