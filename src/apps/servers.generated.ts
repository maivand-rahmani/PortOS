// Written by scripts/app-registry.ts from the folders in src/apps. Do not edit.
import type { AppServer } from "@/entities/app-server";

import beam from "./beam/server";
import watchTogether from "./watch-together/server";

export const appServers: Record<string, AppServer> = {
  "beam": beam,
  "watch-together": watchTogether,
};
