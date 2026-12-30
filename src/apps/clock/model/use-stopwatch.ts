import { useState } from "react";

import { useNow } from "./use-now";

export function useStopwatch() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [accumulated, setAccumulated] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const now = useNow(startedAt === null ? 1000 : 50);
  const isRunning = startedAt !== null;
  const elapsed = accumulated + (startedAt !== null && now ? Math.max(0, now - startedAt) : 0);
  const measure = () => accumulated + (startedAt !== null ? Date.now() - startedAt : 0);

  const toggle = () => {
    if (isRunning) {
      setAccumulated(measure());
      setStartedAt(null);
    } else {
      setStartedAt(Date.now());
    }
  };

  /** Records a lap while running, and clears everything while stopped. */
  const lapOrReset = () => {
    if (isRunning) {
      const total = measure();
      setLaps((current) => [total, ...current]);
    } else {
      setAccumulated(0);
      setLaps([]);
    }
  };

  return { isRunning, elapsed, laps, toggle, lapOrReset };
}
