"use client";

import { useState } from "react";

import type { AppComponentProps } from "@/entities/app";
import { IconButton, Segmented, Toolbar } from "@/shared/ui/mac";

import { useNow } from "../model/use-now";
import { usePlanner } from "../model/use-planner";
import { useStopwatch } from "../model/use-stopwatch";
import { useTimer } from "../model/use-timer";
import { useWorldClock } from "../model/use-world-clock";
import { CitySearch } from "./city-search";
import { PlannerView } from "./planner-view";
import { StopwatchView } from "./stopwatch-view";
import { TimerView } from "./timer-view";
import { WorldClockView } from "./world-clock-view";

const TABS = [
  { value: "world", label: "World Clock" },
  { value: "planner", label: "Planner" },
  { value: "stopwatch", label: "Stopwatch" },
  { value: "timer", label: "Timers" },
] as const;

export function ClockApp({ windowId }: AppComponentProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("world");
  const [use24Hour, setUse24Hour] = useState(true);
  const now = useNow(1000);
  const world = useWorldClock(windowId);
  const planner = usePlanner(world.cities, world.browserTimeZone, use24Hour);
  const stopwatch = useStopwatch();
  const timer = useTimer();

  return (
    <div className="flex h-full flex-col">
      <Toolbar inset>
        <Segmented label="Clock section" value={tab} options={TABS} onChange={setTab} />
        {tab === "world" ? <CitySearch world={world} /> : null}
        {tab === "world" || tab === "planner" ? (
          <IconButton
            label="24-hour time"
            active={use24Hour}
            className={tab === "planner" ? "ml-auto" : undefined}
            onClick={() => setUse24Hour((current) => !current)}
          >
            24h
          </IconButton>
        ) : null}
      </Toolbar>
      <div className="min-h-0 flex-1 overflow-auto">
        {tab === "world" ? <WorldClockView world={world} now={now} use24Hour={use24Hour} /> : null}
        {tab === "planner" ? <PlannerView planner={planner} cities={world.cities} use24Hour={use24Hour} /> : null}
        {tab === "stopwatch" ? <StopwatchView stopwatch={stopwatch} /> : null}
        {tab === "timer" ? <TimerView timer={timer} /> : null}
      </div>
    </div>
  );
}
