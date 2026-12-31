"use client";

import { useEffect, useState } from "react";

/** iOS lays the keyboard over the page, so the shell sizes itself to what stays visible. */
export function useViewport() {
  const [area, setArea] = useState<{ top: number; height: number; keyboard: boolean } | null>(null);

  useEffect(() => {
    const viewport = window.visualViewport;

    if (!viewport) {
      return undefined;
    }

    const measure = () => {
      // Pinch zoom also shrinks the visual viewport; the layout must not follow that.
      if (viewport.scale > 1.01) {
        return;
      }

      setArea({
        top: viewport.offsetTop,
        height: viewport.height,
        keyboard: window.screen.height - viewport.height > window.screen.height * 0.3 && isTyping(),
      });
    };

    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);

    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
    };
  }, []);

  return area;
}

const isTyping = () => Boolean(document.activeElement?.matches("input, textarea, [contenteditable]"));
