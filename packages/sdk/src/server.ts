/** The server side of an app, reached at /api/apps/<app id>/… */
export type AppRequestHandler = (request: Request, path: string[]) => Response | Promise<Response>;

export type AppServer = Partial<Record<"GET" | "POST" | "PUT" | "DELETE", AppRequestHandler>> & {
  /** Keeps state in memory or streams for long, so it needs a host that runs one process. */
  needsLongLivedHost?: boolean;
};

export const defineAppServer = (server: AppServer) => server;
