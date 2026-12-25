"use client";

import { useEffect, useRef } from "react";

import type { AppComponentProps } from "@/entities/app";
import { focusWindowById } from "@/shared/lib";
import { BORING_PORTFOLIO_URL } from "@/shared/lib/portfolio-site";

export function BoringPortfolioApp({ windowId }: AppComponentProps) {
  const pageRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    // Another website keeps every pointer event over it for itself. So while something outside is held, like the
    // header of a window, the page lets the pointer through, or the window would stop following it.
    const setPointerEvents = (value: string) => {
      if (pageRef.current) {
        pageRef.current.style.pointerEvents = value;
      }
    };
    const letThrough = () => setPointerEvents("none");
    const listenAgain = () => setPointerEvents("");

    // A press inside the page doesn't reach the window either. The only sign is that the page has the focus now.
    const focusOwnWindow = () => {
      if (document.activeElement === pageRef.current) {
        focusWindowById(windowId);
      }
    };

    window.addEventListener("pointerdown", letThrough, true);
    window.addEventListener("pointerup", listenAgain, true);
    window.addEventListener("pointercancel", listenAgain, true);
    window.addEventListener("blur", focusOwnWindow);

    return () => {
      window.removeEventListener("pointerdown", letThrough, true);
      window.removeEventListener("pointerup", listenAgain, true);
      window.removeEventListener("pointercancel", listenAgain, true);
      window.removeEventListener("blur", focusOwnWindow);
    };
  }, [windowId]);

  return (
    <iframe
      ref={pageRef}
      src={BORING_PORTFOLIO_URL}
      title="boring-portfolio.html"
      className="block h-full min-h-0 w-full border-0 bg-white"
    />
  );
}
