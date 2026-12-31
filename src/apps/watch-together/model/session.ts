/** What this browser remembers: your name, and your place in the rooms you were in. */
import { readJsonAtPath, writeJsonAtPath } from "../host";

import type { Media } from "./media";
import type { Membership } from "./protocol";

const PATH = "/System/apps/watch-together/session.json";
const KEPT_ROOMS = 10;

export type RememberedRoom = Membership & { media?: Media };

type Session = { name: string; rooms: RememberedRoom[] };

export async function readSession(): Promise<Session> {
  const stored = await readJsonAtPath<Partial<Session>>(PATH).catch(() => null);

  return {
    name: typeof stored?.name === "string" ? stored.name : "",
    rooms: Array.isArray(stored?.rooms) ? stored.rooms : [],
  };
}

export async function rememberMembership(member: RememberedRoom, name: string) {
  const session = await readSession();

  await writeJsonAtPath(PATH, {
    name: name || session.name,
    rooms: [member, ...session.rooms.filter((entry) => entry.roomId !== member.roomId)].slice(0, KEPT_ROOMS),
  });
}

export async function rememberName(name: string) {
  await writeJsonAtPath(PATH, { ...(await readSession()), name });
}

export async function forgetRoom(roomId: string) {
  const session = await readSession();

  await writeJsonAtPath(PATH, { ...session, rooms: session.rooms.filter((entry) => entry.roomId !== roomId) });
}
