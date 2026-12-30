"use client";

import { useEffect } from "react";

import { useOSStore } from "@/processes";
import { openAppWith } from "@/processes/os/sdk/windows";

/**
 * Opens the app a link asks for: `/?open=<app id>&…` hands the app the other values as
 * its request. Waits for the saved session, so restored windows don't open on top of it.
 */
export function useLaunchLink() {
  const booted = useOSStore((state) => state.bootPhase === "ready");
  const restored = useOSStore((state) => state.sessionHydrated);

  useEffect(() => {
    if (!booted || !restored) {
      return;
    }

    const url = new URL(window.location.href);
    const appId = url.searchParams.get("open");

    if (!appId || !useOSStore.getState().appMap[appId]) {
      return;
    }

    url.searchParams.delete("open");

    const request = Object.fromEntries(url.searchParams);

    // Used once: a reload restores the window instead.
    window.history.replaceState(null, "", url.pathname);
    void openAppWith(appId, { request });
  }, [booted, restored]);
}
