import { appUrl } from "@portos/sdk";

import type { Member, PollReply, SignalFailure, SignalRequest } from "./protocol";

export class SignalError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function ask<T>(request: SignalRequest): Promise<T> {
  let response: Response;

  try {
    response = await fetch(appUrl("beam"), { method: "POST", body: JSON.stringify(request), keepalive: request.type === "close" });
  } catch {
    throw new SignalError(0, "Can't reach the server. Check your connection.");
  }

  const body = (await response.json().catch(() => null)) as T | SignalFailure | null;

  if (!response.ok || !body) {
    throw new SignalError(response.status, (body as SignalFailure | null)?.error ?? "The server didn't answer.");
  }

  return body as T;
}

export const signaling = {
  open: () => ask<Member>({ type: "open" }),
  join: (code: string) => ask<Member>({ type: "join", code }),
  send: (member: Member, signal: Extract<SignalRequest, { type: "send" }>["signal"]) =>
    ask({ ...member, type: "send", signal }),
  poll: (member: Member) => ask<PollReply>({ ...member, type: "poll" }),
  close: (member: Member) => ask({ ...member, type: "close" }).catch(() => {}),
};
