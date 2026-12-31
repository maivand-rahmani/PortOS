"use client";

import { installedApps } from "@/apps";
import { useOSStore } from "@/processes";
import { useDeviceIfKnown } from "@/processes/os/model/device";
import { connectApps } from "@/processes/os/sdk/host";
import { DesktopShell } from "@/widgets/desktop-shell";
import { PhoneShell } from "@/widgets/phone-shell";

// The entry point: apps are registered here, the runtime runs them, the shell draws them.
connectApps();
useOSStore.getState().registerApps(installedApps);

export function PortOs() {
  const device = useDeviceIfKnown();

  // The server can't know the screen, so it sends a black one, like a machine not yet on.
  if (!device) {
    return <div className="h-dvh bg-black" />;
  }

  return device.isPhone ? <PhoneShell /> : <DesktopShell />;
}
