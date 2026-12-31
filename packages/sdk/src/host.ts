/** Where PortOS plugs itself in. Apps never call this; PortOS and tests do, once. */
import type { PortosHost } from "./types";

const holder = globalThis as { portosHost?: PortosHost };

export function connectHost(host: PortosHost) {
  holder.portosHost = host;
}

export function getHost() {
  if (!holder.portosHost) {
    throw new Error("@portos/sdk is not running inside PortOS. In tests, use connectHost(createTestHost()).");
  }

  return holder.portosHost;
}
