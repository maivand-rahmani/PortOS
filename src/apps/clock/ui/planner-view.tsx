import { Button } from "@/shared/ui/mac";

import { createNowPlannerValue, formatPlannerTimeLabel, getPlannerStatus, getPlannerStatusLabel } from "../model/clock-helpers";
import type { ClockTimeZoneOption } from "../model/content";
import { buildTomorrowMorningPlannerValue, getClockHour, shiftPlannerDateTime } from "../model/time";
import type { usePlanner } from "../model/use-planner";

type PlannerViewProps = {
  planner: ReturnType<typeof usePlanner>;
  cities: ClockTimeZoneOption[];
  use24Hour: boolean;
};

export function PlannerView({ planner, cities, use24Hour }: PlannerViewProps) {
  const { timestamp } = planner;

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="datetime-local"
          aria-label="Meeting time"
          value={planner.value}
          onChange={(event) => planner.setValue(event.target.value)}
          className="h-7 rounded-md border border-mac-separator bg-mac-control px-2"
        />
        <Button onClick={() => planner.setValue((current) => shiftPlannerDateTime(current, -1))}>−1 h</Button>
        <Button onClick={() => planner.setValue((current) => shiftPlannerDateTime(current, 1))}>+1 h</Button>
        <Button onClick={() => planner.setValue(createNowPlannerValue())}>Now</Button>
        <Button onClick={() => planner.setValue(buildTomorrowMorningPlannerValue())}>Tomorrow morning</Button>
        <Button variant="primary" className="ml-auto" disabled={!timestamp} onClick={() => void planner.copy()}>
          {planner.copyStatus === "copied" ? "Copied" : "Copy summary"}
        </Button>
      </div>
      {planner.copyStatus === "unsupported" ? (
        <p role="alert" className="text-red-500">Copying is not available in this browser.</p>
      ) : null}
      <ul className="overflow-hidden rounded-lg bg-mac-fill">
        {timestamp
          ? cities.map((city) => (
              <li key={city.timeZone} className="flex gap-3 border-b border-mac-separator px-3 py-2 last:border-b-0">
                <span className="min-w-0 flex-1 truncate font-medium">{city.city}</span>
                <span className="tabular-nums">{formatPlannerTimeLabel(city.timeZone, timestamp, use24Hour)}</span>
                <span className="w-20 text-right text-mac-secondary">
                  {getPlannerStatusLabel(getPlannerStatus(getClockHour(city.timeZone, timestamp)))}
                </span>
              </li>
            ))
          : null}
      </ul>
    </div>
  );
}
