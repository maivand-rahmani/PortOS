import { useEffect, useState } from "react";

import { buildPlannerSummary } from "./clock-helpers";
import type { ClockTimeZoneOption } from "./content";
import { buildTomorrowMorningPlannerValue, getClockHour } from "./time";

export function usePlanner(cities: ClockTimeZoneOption[], browserTimeZone: string, use24Hour: boolean) {
  const [value, setValue] = useState(buildTomorrowMorningPlannerValue);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "unsupported">("idle");
  const timestamp = Number.isNaN(Date.parse(value)) ? null : Date.parse(value);

  useEffect(() => {
    if (copyStatus !== "copied") {
      return;
    }

    const timeoutId = window.setTimeout(() => setCopyStatus("idle"), 1800);

    return () => window.clearTimeout(timeoutId);
  }, [copyStatus]);

  const copy = async () => {
    if (!timestamp || !navigator.clipboard) {
      setCopyStatus("unsupported");
      return;
    }

    await navigator.clipboard.writeText(
      buildPlannerSummary(cities, timestamp, use24Hour, browserTimeZone, getClockHour),
    );
    setCopyStatus("copied");
  };

  return { value, setValue, timestamp, copy, copyStatus };
}
