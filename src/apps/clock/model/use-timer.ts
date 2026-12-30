import { useEffect, useState } from "react";

import { useOSStore } from "@/processes";

export function useTimer() {
  const pushNotification = useOSStore((state) => state.pushNotification);
  const [minutes, setMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [pausedLeft, setPausedLeft] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const [total, setTotal] = useState(0);
  const isRunning = endsAt !== null;
  const isSet = isRunning || pausedLeft !== null;

  useEffect(() => {
    if (endsAt === null) {
      return;
    }

    const intervalId = window.setInterval(() => {
      const remaining = endsAt - Date.now();

      setLeft(Math.max(0, remaining));

      if (remaining <= 0) {
        setEndsAt(null);
        pushNotification({ title: "Timer", body: "Time is up.", level: "info", appId: "clock" });
      }
    }, 200);

    return () => window.clearInterval(intervalId);
  }, [endsAt, pushNotification]);

  const run = (duration: number) => {
    setPausedLeft(null);
    setLeft(duration);
    setEndsAt(Date.now() + duration);
  };

  const start = () => {
    const duration = (minutes * 60 + seconds) * 1000;

    if (duration > 0) {
      setTotal(duration);
      run(duration);
    }
  };

  const startPreset = (presetMinutes: number) => {
    setMinutes(presetMinutes);
    setSeconds(0);
    setTotal(presetMinutes * 60_000);
    run(presetMinutes * 60_000);
  };

  const toggle = () => {
    if (endsAt !== null) {
      setPausedLeft(Math.max(0, endsAt - Date.now()));
      setEndsAt(null);
    } else if (pausedLeft !== null) {
      run(pausedLeft);
    }
  };

  const cancel = () => {
    setEndsAt(null);
    setPausedLeft(null);
  };

  return {
    minutes,
    seconds,
    setMinutes,
    setSeconds,
    isRunning,
    isSet,
    remaining: pausedLeft ?? left,
    total,
    start,
    startPreset,
    toggle,
    cancel,
  };
}
