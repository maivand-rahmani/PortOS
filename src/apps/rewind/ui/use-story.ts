/** Where the story is, and how long the slide on screen has been showing. */
import { useCallback, useEffect, useRef, useState } from "react";

export const SLIDE_SECONDS = 8;

export function useStory(count: number, running: boolean, onEnd: () => void) {
  const [index, setIndex] = useState(0);
  const elapsed = useRef(0);
  const bar = useRef<HTMLSpanElement | null>(null);
  const endRef = useRef(onEnd);

  useEffect(() => {
    endRef.current = onEnd;
  });

  const go = useCallback(
    (step: number) => {
      if (index + step >= count) {
        endRef.current();

        return;
      }

      elapsed.current = 0;
      setIndex(Math.max(0, index + step));
    },
    [index, count],
  );

  useEffect(() => {
    let frame = 0;
    let last: number | null = null;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (now: number) => {
      const passed = last === null ? 0 : (now - last) / 1000;

      last = now;

      // Reduce Motion: slides show complete and wait to be turned.
      if (still) elapsed.current = SLIDE_SECONDS;
      else if (running) elapsed.current += passed;

      if (bar.current) {
        bar.current.style.width = `${still ? 100 : Math.min(100, (elapsed.current / SLIDE_SECONDS) * 100)}%`;
      }

      if (!still && elapsed.current >= SLIDE_SECONDS && index < count - 1) go(1);
      else frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [index, count, running, go]);

  const clock = useCallback(() => elapsed.current, []);

  return { index, go, clock, bar };
}
