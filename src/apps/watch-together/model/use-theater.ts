"use client";

/** The big view: full screen where the browser can, otherwise the video takes the whole window. */
import { useEffect, useState, type RefObject } from "react";

export function useTheater(target: RefObject<HTMLElement | null>) {
  const [on, setOn] = useState(false);

  // Leaving full screen with Esc or a swipe also leaves the big view.
  useEffect(() => {
    const sync = () => {
      if (!document.fullscreenElement) {
        setOn(false);
      }
    };

    document.addEventListener("fullscreenchange", sync);

    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggle = () => {
    if (on) {
      setOn(false);

      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }

      return;
    }

    setOn(true);
    // iPhone has no full screen for a page element: the big view alone has to do there.
    void target.current?.requestFullscreen?.().catch(() => {});
  };

  return { on, toggle };
}
