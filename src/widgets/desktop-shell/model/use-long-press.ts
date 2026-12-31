"use client";

import { useEffect } from "react";

const HOLD_MS = 500;
const SLOP = 10;

/**
 * Touch and hold opens what a right click opens. Android does that itself and iOS doesn't,
 * so without this no context menu, in the shell or in any app, can be reached on an iPhone.
 */
export function useLongPress() {
  useEffect(() => {
    let timer: number | undefined;
    let start = { x: 0, y: 0 };
    let swallowClick = false;

    const cancel = () => window.clearTimeout(timer);

    const down = (event: PointerEvent) => {
      cancel();
      swallowClick = false;

      const target = event.target;

      if (event.pointerType !== "touch" || !(target instanceof Element) || target.closest("input, textarea")) {
        return;
      }

      start = { x: event.clientX, y: event.clientY };
      timer = window.setTimeout(() => {
        const menu = new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX: start.x,
          clientY: start.y,
          button: 2,
        });

        // False when something took it: then lifting the finger must not also click.
        swallowClick = !target.dispatchEvent(menu);
      }, HOLD_MS);
    };

    const move = (event: PointerEvent) => {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > SLOP) {
        cancel();
      }
    };

    const click = (event: MouseEvent) => {
      if (swallowClick) {
        swallowClick = false;
        event.stopPropagation();
        event.preventDefault();
      }
    };

    /** The browser's own long press got there first. */
    const native = (event: MouseEvent) => {
      if (event.isTrusted) {
        cancel();
      }
    };

    const listeners = [
      ["pointerdown", down],
      ["pointermove", move],
      ["pointerup", cancel],
      ["pointercancel", cancel],
      ["click", click],
      ["contextmenu", native],
    ] as const;

    listeners.forEach(([type, listener]) => window.addEventListener(type, listener as EventListener, true));

    return () => {
      cancel();
      listeners.forEach(([type, listener]) => window.removeEventListener(type, listener as EventListener, true));
    };
  }, []);
}
