import { cancelTimer, pauseTimer, runTimer, useTimerStore } from "./timer-store";
import { useNow } from "./use-now";

export function useTimer() {
  const { minutes, seconds, total, endsAt, pausedLeft } = useTimerStore();
  const isRunning = endsAt !== null;
  const now = useNow(isRunning ? 200 : 1000);
  // `now` can be older than the start of the timer, so never show more than the total.
  const remaining = pausedLeft ?? (endsAt !== null && now ? Math.min(total, Math.max(0, endsAt - now)) : total);

  const startFor = (duration: number) => {
    if (duration > 0) {
      useTimerStore.setState({ total: duration });
      runTimer(duration);
    }
  };

  return {
    minutes,
    seconds,
    setMinutes: (next: number) => useTimerStore.setState({ minutes: next }),
    setSeconds: (next: number) => useTimerStore.setState({ seconds: next }),
    isRunning,
    isSet: isRunning || pausedLeft !== null,
    remaining,
    total,
    start: () => startFor((minutes * 60 + seconds) * 1000),
    startPreset: (presetMinutes: number) => {
      useTimerStore.setState({ minutes: presetMinutes, seconds: 0 });
      startFor(presetMinutes * 60_000);
    },
    toggle: () => {
      if (isRunning) {
        pauseTimer();
      } else if (pausedLeft !== null) {
        runTimer(pausedLeft);
      }
    },
    cancel: cancelTimer,
  };
}
