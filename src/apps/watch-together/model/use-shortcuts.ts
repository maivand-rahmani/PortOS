"use client";

/** The keys every video player answers to, while this window is in front. */
import { useEffect, useRef } from "react";

import { useIsActiveWindow } from "../host";

export type Shortcuts = Partial<Record<"toggle" | "back" | "forward" | "mute" | "theater", () => void>>;

const KEYS: Record<string, keyof Shortcuts> = {
  " ": "toggle",
  k: "toggle",
  j: "back",
  arrowleft: "back",
  l: "forward",
  arrowright: "forward",
  m: "mute",
  f: "theater",
};

export function useShortcuts(windowId: string, shortcuts: Shortcuts) {
  const active = useIsActiveWindow(windowId);
  const latest = useRef(shortcuts);

  useEffect(() => {
    latest.current = shortcuts;
  });

  useEffect(() => {
    if (!active) {
      return undefined;
    }

    const onKey = (event: KeyboardEvent) => {
      const action = KEYS[event.key.toLowerCase()];
      const typing =
        event.target instanceof Element && event.target.closest("input, textarea, select, button, [role='switch']");

      if (action && !typing && !event.metaKey && !event.ctrlKey && !event.altKey && latest.current[action]) {
        event.preventDefault();
        latest.current[action]?.();
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [active]);
}
