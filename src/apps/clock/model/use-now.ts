import { useEffect, useState } from "react";

/** The current time, refreshed every `intervalMs`. Null until mounted. */
export function useNow(intervalMs: number) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const firstId = window.setTimeout(update, 0);
    const intervalId = window.setInterval(update, intervalMs);

    return () => {
      window.clearTimeout(firstId);
      window.clearInterval(intervalId);
    };
  }, [intervalMs]);

  return now;
}
