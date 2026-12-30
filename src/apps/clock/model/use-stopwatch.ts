import { create } from "zustand";

import { useNow } from "./use-now";

/** Kept outside the window, so that minimizing Clock does not reset the stopwatch. */
const useStopwatchStore = create<{ startedAt: number | null; accumulated: number; laps: number[] }>(() => ({
  startedAt: null,
  accumulated: 0,
  laps: [],
}));

export function useStopwatch() {
  const { startedAt, accumulated, laps } = useStopwatchStore();
  const now = useNow(startedAt === null ? 1000 : 50);
  const isRunning = startedAt !== null;
  const elapsed = accumulated + (startedAt !== null && now ? Math.max(0, now - startedAt) : 0);
  const measure = () => accumulated + (startedAt !== null ? Date.now() - startedAt : 0);

  const toggle = () => {
    if (isRunning) {
      useStopwatchStore.setState({ accumulated: measure(), startedAt: null });
    } else {
      useStopwatchStore.setState({ startedAt: Date.now() });
    }
  };

  /** Records a lap while running, and clears everything while stopped. */
  const lapOrReset = () => {
    if (isRunning) {
      const total = measure();
      useStopwatchStore.setState({ laps: [total, ...laps] });
    } else {
      useStopwatchStore.setState({ accumulated: 0, laps: [] });
    }
  };

  return { isRunning, elapsed, laps, toggle, lapOrReset };
}
