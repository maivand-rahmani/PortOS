"use client";

import { useEffect, useState } from "react";

import {
  FULLSCREEN_CHROME_EDGE_THRESHOLD,
  FULLSCREEN_CHROME_HIDE_DELAY,
} from "./desktop-shell.constants";

/** In a full screen space, the menu bar and Dock appear only near their screen edge. */
export function useFullscreenChrome(isFullscreen: boolean, keepMenuBar: boolean) {
  const [isMenuBarRevealed, setMenuBarRevealed] = useState(false);
  const [isDockRevealed, setDockRevealed] = useState(false);

  useEffect(() => {
    if (!isFullscreen) {
      return undefined;
    }

    const timers: { menu?: number; dock?: number } = {};
    const update = (key: "menu" | "dock", isNear: boolean, setRevealed: (value: boolean) => void) => {
      if (isNear) {
        window.clearTimeout(timers[key]);
        timers[key] = undefined;
        setRevealed(true);
        return;
      }

      timers[key] ??= window.setTimeout(() => {
        setRevealed(false);
        timers[key] = undefined;
      }, FULLSCREEN_CHROME_HIDE_DELAY);
    };
    const handlePointerMove = (event: PointerEvent) => {
      // Stay open while the pointer is over the bar or one of its menus.
      const overMenu = event.target instanceof Element && Boolean(event.target.closest("header [role='menu']"));
      const overDock = event.target instanceof Element && Boolean(event.target.closest("footer"));

      update("menu", overMenu || event.clientY <= FULLSCREEN_CHROME_EDGE_THRESHOLD + 24 * Number(isMenuBarRevealed), setMenuBarRevealed);
      update("dock", overDock || window.innerHeight - event.clientY <= FULLSCREEN_CHROME_EDGE_THRESHOLD, setDockRevealed);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    return () => {
      window.clearTimeout(timers.menu);
      window.clearTimeout(timers.dock);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [isFullscreen, isMenuBarRevealed]);

  return {
    showMenuBar: !isFullscreen || isMenuBarRevealed || keepMenuBar,
    showDock: !isFullscreen || isDockRevealed,
  };
}
