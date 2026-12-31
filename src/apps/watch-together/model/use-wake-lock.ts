"use client";

/** Keeps the screen on while you're in a room: nobody touches a phone during a film. */
import { useEffect } from "react";

export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let done = false;

    const hold = async () => {
      if (done || document.hidden || !navigator.wakeLock) {
        return;
      }

      try {
        const next = await navigator.wakeLock.request("screen");

        if (done) {
          void next.release();
        } else {
          lock = next;
        }
      } catch {
        // Low battery, or the browser says no. The film plays all the same.
      }
    };

    void hold();
    // The browser lets go of the lock whenever the page is hidden.
    document.addEventListener("visibilitychange", hold);

    return () => {
      done = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, []);
}
