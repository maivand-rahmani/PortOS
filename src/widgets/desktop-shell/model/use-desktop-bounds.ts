"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useOSStore } from "@/processes";
import type { DesktopBounds, WindowPosition } from "@/entities/window";

import { DESKTOP_INSETS } from "./desktop-shell.constants";

/** Measures the desktop, keeps windows inside it, and converts pointer coordinates. */
export function useDesktopBounds() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [desktopBounds, setDesktopBounds] = useState<DesktopBounds | null>(null);
  const resizeWindowsToBounds = useOSStore((state) => state.resizeWindowsToBounds);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return undefined;
    }

    const measure = () => {
      const rect = container.getBoundingClientRect();

      setDesktopBounds({
        width: rect.width,
        height: rect.height,
        insetTop: DESKTOP_INSETS.top,
        insetRight: DESKTOP_INSETS.right,
        insetBottom: DESKTOP_INSETS.bottom,
        insetLeft: DESKTOP_INSETS.left,
      });
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (desktopBounds) {
      resizeWindowsToBounds(desktopBounds);
    }
  }, [desktopBounds, resizeWindowsToBounds]);

  const getContainerPointer = useCallback((pointer: WindowPosition): WindowPosition => {
    const rect = containerRef.current?.getBoundingClientRect();

    return rect ? { x: pointer.x - rect.left, y: pointer.y - rect.top } : pointer;
  }, []);

  return { containerRef, desktopBounds, getContainerPointer };
}
