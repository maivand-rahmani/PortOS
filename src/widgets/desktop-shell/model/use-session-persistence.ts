"use client";

import { useEffect } from "react";

import { serializeSessionModel, useOSStore } from "@/processes";
import type { DesktopBounds } from "@/entities/window";

/** Restores the saved session and saves window changes back shortly after they happen. */
export function useSessionPersistence(desktopBounds: DesktopBounds | null) {
  const windows = useOSStore((state) => state.windows);
  const activeWindowId = useOSStore((state) => state.activeWindowId);
  const currentWorkspaceId = useOSStore((state) => state.currentWorkspaceId);
  const bootPhase = useOSStore((state) => state.bootPhase);
  const sessionHydrated = useOSStore((state) => state.sessionHydrated);
  const hydrateSession = useOSStore((state) => state.hydrateSession);
  const persistSessionSnapshot = useOSStore((state) => state.persistSessionSnapshot);
  const windowState = useOSStore((state) => state.windowState);

  useEffect(() => {
    if (desktopBounds && !sessionHydrated) {
      void hydrateSession(desktopBounds);
    }
  }, [desktopBounds, hydrateSession, sessionHydrated]);

  useEffect(() => {
    if (!sessionHydrated || bootPhase !== "ready") {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      const state = useOSStore.getState();

      void persistSessionSnapshot(
        serializeSessionModel({
          workspaces: state.workspaces,
          windows: state.windows,
          activeWindowId: state.activeWindowId,
          currentWorkspaceId: state.currentWorkspaceId,
          windowState: state.windowState,
        }),
      );
    }, 260);

    return () => window.clearTimeout(timeoutId);
  }, [activeWindowId, bootPhase, currentWorkspaceId, persistSessionSnapshot, sessionHydrated, windowState, windows]);
}
