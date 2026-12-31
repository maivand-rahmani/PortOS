import { formatStopwatch } from "../model/format-duration";
import type { useStopwatch } from "../model/use-stopwatch";
import { RoundButton } from "./round-button";

export function StopwatchView({ stopwatch }: { stopwatch: ReturnType<typeof useStopwatch> }) {
  const { elapsed, isRunning, laps } = stopwatch;

  return (
    <div className="flex h-full flex-col items-center gap-4 p-5">
      <p className="text-[72px] @max-sm:text-[56px] font-extralight tabular-nums">{formatStopwatch(elapsed)}</p>
      <div className="flex w-full max-w-[360px] justify-between">
        <RoundButton disabled={!isRunning && elapsed === 0} onClick={stopwatch.lapOrReset}>
          {isRunning || elapsed === 0 ? "Lap" : "Reset"}
        </RoundButton>
        <RoundButton tone={isRunning ? "stop" : "go"} onClick={stopwatch.toggle}>
          {isRunning ? "Stop" : "Start"}
        </RoundButton>
      </div>
      <ol className="min-h-0 w-full max-w-[360px] flex-1 overflow-auto">
        {laps.map((total, index) => (
          <li key={laps.length - index} className="flex justify-between border-b border-mac-separator py-1.5 tabular-nums">
            <span>Lap {laps.length - index}</span>
            <span>{formatStopwatch(total - (laps[index + 1] ?? 0))}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
