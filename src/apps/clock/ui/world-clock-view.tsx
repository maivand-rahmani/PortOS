import { X } from "lucide-react";

import { cn } from "@/shared/lib";

import type { useWorldClock } from "../model/use-world-clock";
import { buildClockComparisonLabel, getClockDate } from "../model/time";
import { AnalogFace } from "./analog-face";

type WorldClockViewProps = {
  world: ReturnType<typeof useWorldClock>;
  now: number | null;
  use24Hour: boolean;
};

export function WorldClockView({ world, now, use24Hour }: WorldClockViewProps) {
  if (now === null) {
    return null;
  }

  if (world.cities.length === 0) {
    return <p className="m-auto text-mac-secondary">No cities. Search to add one.</p>;
  }

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] content-start gap-4 p-5">
      {world.cities.map((city) => (
        <li
          key={city.timeZone}
          className={cn(
            "group relative flex flex-col items-center gap-1 rounded-xl bg-mac-fill px-3 py-4 text-center",
            world.highlighted === city.timeZone && "ring-3 ring-accent",
          )}
        >
          <button
            type="button"
            aria-label={`Remove ${city.city}`}
            title="Remove"
            onClick={() => world.removeCity(city.timeZone)}
            className="absolute left-2 top-2 rounded-full bg-mac-control p-1 text-mac-secondary opacity-0 shadow focus-visible:opacity-100 group-hover:opacity-100"
          >
            <X className="h-3 w-3" />
          </button>
          <AnalogFace {...getClockDate(city.timeZone, now)} />
          <span className="mt-2 w-full truncate font-semibold">{city.city}</span>
          <span className="text-[12px] text-mac-secondary">
            {buildClockComparisonLabel(city.timeZone, world.browserTimeZone, now)}
          </span>
          <span className="text-[20px] font-light tabular-nums">
            {new Intl.DateTimeFormat("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: !use24Hour,
              timeZone: city.timeZone,
            }).format(now)}
          </span>
        </li>
      ))}
    </ul>
  );
}
