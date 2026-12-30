import { create } from "zustand";

import { useOSStore } from "@/processes";

/**
 * The countdown lives outside the Clock window, because a minimized window is
 * unmounted and the timer still has to finish and notify.
 */
type TimerState = {
  minutes: number;
  seconds: number;
  total: number;
  endsAt: number | null;
  pausedLeft: number | null;
};

export const useTimerStore = create<TimerState>(() => ({
  minutes: 5,
  seconds: 0,
  total: 0,
  endsAt: null,
  pausedLeft: null,
}));

let timeoutId: ReturnType<typeof setTimeout> | undefined;

function finish() {
  useTimerStore.setState({ endsAt: null, pausedLeft: null });
  useOSStore.getState().pushNotification({ title: "Timer", body: "Time is up.", level: "info", appId: "clock" });
}

export function runTimer(duration: number) {
  clearTimeout(timeoutId);
  timeoutId = setTimeout(finish, duration);
  useTimerStore.setState({ endsAt: Date.now() + duration, pausedLeft: null });
}

export function pauseTimer() {
  const { endsAt } = useTimerStore.getState();

  if (endsAt !== null) {
    clearTimeout(timeoutId);
    useTimerStore.setState({ endsAt: null, pausedLeft: Math.max(0, endsAt - Date.now()) });
  }
}

export function cancelTimer() {
  clearTimeout(timeoutId);
  useTimerStore.setState({ endsAt: null, pausedLeft: null });
}
