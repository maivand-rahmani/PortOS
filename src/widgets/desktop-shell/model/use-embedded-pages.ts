"use client";

import { useEffect, type RefObject } from "react";

/**
 * Lets a window that shows another website in an iframe behave like every other window. The iframe keeps all pointer
 * events for itself, so without this a press inside it wouldn't raise the window, and dragging would stop over it.
 */
export function useEmbeddedPages(surfaceRef: RefObject<HTMLElement | null>, onFocus: () => void): void {
  useEffect(() => {
    // The only sign of a press inside the page is that the iframe has the focus now.
    const focusOwnWindow = () => {
      const { activeElement } = document;

      if (activeElement instanceof HTMLIFrameElement && surfaceRef.current?.contains(activeElement)) {
        onFocus();
      }
    };

    window.addEventListener("blur", focusOwnWindow);

    return () => window.removeEventListener("blur", focusOwnWindow);
  }, [surfaceRef, onFocus]);

  useEffect(() => {
    // While something outside is held, like the header of a window, the pages let the pointer through.
    const setPointerEvents = (value: string) => {
      surfaceRef.current?.querySelectorAll("iframe").forEach((page) => {
        page.style.pointerEvents = value;
      });
    };
    const letThrough = () => setPointerEvents("none");
    const listenAgain = () => setPointerEvents("");

    window.addEventListener("pointerdown", letThrough, true);
    window.addEventListener("pointerup", listenAgain, true);
    window.addEventListener("pointercancel", listenAgain, true);

    return () => {
      window.removeEventListener("pointerdown", letThrough, true);
      window.removeEventListener("pointerup", listenAgain, true);
      window.removeEventListener("pointercancel", listenAgain, true);
    };
  }, [surfaceRef]);
}
