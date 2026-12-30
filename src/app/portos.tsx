"use client";

import { installedApps } from "@/apps";
import { useOSStore } from "@/processes";
import { DesktopShell } from "@/widgets/desktop-shell";

// The entry point: apps are registered here, the runtime runs them, the shell draws them.
useOSStore.getState().registerApps(installedApps);

export function PortOs() {
  return <DesktopShell />;
}
