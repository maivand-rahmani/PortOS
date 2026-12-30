"use client";

import { useEffect } from "react";

import { useOSStore } from "@/processes";
import { tellPortfolioReady } from "@/shared/lib/portfolio-site";

/** Browser events the system reacts to: connectivity, unsaved work, embed handshake. */
export function useSystemEvents() {
  const hasDirtyWindows = useOSStore((state) => state.hasDirtyWindows);

  // A website that shows PortOS inside itself waits for this.
  useEffect(tellPortfolioReady, []);

  useEffect(() => {
    const notify = (body: string, level: "warning" | "info") => () => {
      useOSStore.getState().pushNotification({ title: "Network", body, level, appId: "system" });
    };
    const handleOffline = notify("You are offline. Some features may be unavailable.", "warning");
    const handleOnline = notify("You are back online.", "info");

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hasDirtyWindows) {
        event.preventDefault();
        event.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasDirtyWindows]);
}
