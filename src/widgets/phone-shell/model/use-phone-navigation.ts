"use client";

import { useEffect, useRef, useState } from "react";

import { goBackInWindow, useOSStore } from "@/processes";

const APP_ENTRY = "app";
const onAppEntry = () => window.history.state?.portos === APP_ENTRY;

/**
 * Which screen the phone shows. One browser history entry stands for "inside an app", so
 * the back gesture leaves a detail screen first, then the app, and only then the site.
 */
export function usePhoneNavigation() {
  const [isSwitcherOpen, setSwitcherOpen] = useState(false);
  const activeWindowId = useOSStore((state) => state.activeWindowId);
  const windows = useOSStore((state) => state.windows);
  const visibleId =
    windows.find((window) => window.id === activeWindowId && !window.isMinimized)?.id ?? null;
  const leaving = useRef(false);

  useEffect(() => {
    if (visibleId && !onAppEntry()) {
      window.history.pushState({ portos: APP_ENTRY }, "");
    }
  }, [visibleId]);

  useEffect(() => {
    const handlePop = () => {
      const store = useOSStore.getState();
      const goHome = leaving.current;

      leaving.current = false;

      if (!goHome && store.activeWindowId && goBackInWindow(store.activeWindowId)) {
        window.history.pushState({ portos: APP_ENTRY }, "");
        return;
      }

      store.showHome();
    };

    window.addEventListener("popstate", handlePop);

    return () => window.removeEventListener("popstate", handlePop);
  }, []);

  const goHome = () => {
    setSwitcherOpen(false);

    if (onAppEntry()) {
      leaving.current = true;
      window.history.back();
    } else {
      useOSStore.getState().showHome();
    }
  };

  return {
    visibleId,
    isSwitcherOpen,
    openSwitcher: () => setSwitcherOpen((open) => !open),
    closeSwitcher: () => setSwitcherOpen(false),
    goHome,
  };
}
