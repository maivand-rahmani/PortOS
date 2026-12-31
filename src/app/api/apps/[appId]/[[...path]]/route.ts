/**
 * The one server route of every app. An app adds `server/index.ts` to its folder and is
 * reachable at /api/apps/<app id>/…; nothing here changes.
 */
import { appServers } from "@/apps/servers.generated";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Method = "GET" | "POST" | "PUT" | "DELETE";
type Context = { params: Promise<{ appId: string; path?: string[] }> };

const fail = (status: number, code: string, error: string) => Response.json({ error, code }, { status });

async function dispatch(method: Method, request: Request, { params }: Context) {
  const { appId, path = [] } = await params;
  const server = Object.hasOwn(appServers, appId) ? appServers[appId] : undefined;
  const handler = server?.[method];

  if (!handler) {
    return fail(404, "missing", "There is nothing at this address.");
  }

  // A serverless host runs many processes, so what one remembers the next doesn't know.
  if (server.needsLongLivedHost && process.env.VERCEL) {
    return fail(503, "unavailable", "This isn't set up on this site yet.");
  }

  return handler(request, path);
}

export const GET = (request: Request, context: Context) => dispatch("GET", request, context);
export const POST = (request: Request, context: Context) => dispatch("POST", request, context);
export const PUT = (request: Request, context: Context) => dispatch("PUT", request, context);
export const DELETE = (request: Request, context: Context) => dispatch("DELETE", request, context);
