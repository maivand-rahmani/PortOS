/** What this browser remembers: your name, and your place in the rooms you were in. */
import { readJsonAtPath, writeJsonAtPath } from "@/processes/os/sdk/files";

import type { Membership } from "./protocol";

const PATH = "/System/apps/watch-together/session.json";
const KEPT_ROOMS = 10;

type Session = { name: string; rooms: Membership[] };

export async function readSession(): Promise<Session> {
  const stored = await readJsonAtPath<Partial<Session>>(PATH).catch(() => null);

  return {
    name: typeof stored?.name === "string" ? stored.name : "",
    rooms: Array.isArray(stored?.rooms) ? stored.rooms : [],
  };
}

export async function rememberMembership(member: Membership, name: string) {
  const session = await readSession();

  await writeJsonAtPath(PATH, {
    name: name || session.name,
    rooms: [member, ...session.rooms.filter((entry) => entry.roomId !== member.roomId)].slice(0, KEPT_ROOMS),
  });
}
