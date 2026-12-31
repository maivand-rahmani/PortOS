import { Button } from "@/shared/ui/mac";

import { formatCountdown } from "../model/format-duration";
import type { useTimer } from "../model/use-timer";
import { RoundButton } from "./round-button";

const PRESET_MINUTES = [1, 5, 10, 25];

function DurationInput({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (next: number) => void }) {
  return (
    <label className="flex flex-col items-center gap-1 text-[12px] text-mac-secondary">
      <input
        type="number"
        min={0}
        max={max}
        value={value}
        onChange={(event) => onChange(Math.min(max, Math.max(0, Math.floor(Number(event.target.value) || 0))))}
        className="w-24 rounded-lg bg-mac-fill text-center text-[44px] font-extralight tabular-nums text-mac-label outline-none focus:ring-3 focus:ring-accent/40"
      />
      {label}
    </label>
  );
}

export function TimerView({ timer }: { timer: ReturnType<typeof useTimer> }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-8 p-5 @max-xl:gap-5">
      {timer.isSet ? (
        <div className="relative flex h-56 w-56 shrink-0 items-center justify-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r="47" fill="none" strokeWidth="4" className="stroke-mac-fill" />
            <circle
              cx="50"
              cy="50"
              r="47"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${timer.total ? (timer.remaining / timer.total) * 100 : 0} 100`}
              className="stroke-[#ff9f0a]"
            />
          </svg>
          <p role="timer" className="text-[52px] font-extralight tabular-nums">{formatCountdown(timer.remaining)}</p>
        </div>
      ) : (
        <div className="flex gap-4">
          <DurationInput label="minutes" value={timer.minutes} max={999} onChange={timer.setMinutes} />
          <DurationInput label="seconds" value={timer.seconds} max={59} onChange={timer.setSeconds} />
        </div>
      )}
      {timer.isSet ? null : (
        <div className="flex flex-wrap justify-center gap-2">
          {PRESET_MINUTES.map((minutes) => (
            <Button key={minutes} onClick={() => timer.startPreset(minutes)}>
              {minutes} min
            </Button>
          ))}
        </div>
      )}
      <div className="flex w-full max-w-[360px] justify-between">
        <RoundButton disabled={!timer.isSet} onClick={timer.cancel}>Cancel</RoundButton>
        {timer.isSet ? (
          <RoundButton tone={timer.isRunning ? "pause" : "go"} onClick={timer.toggle}>
            {timer.isRunning ? "Pause" : "Resume"}
          </RoundButton>
        ) : (
          <RoundButton tone="go" disabled={timer.minutes === 0 && timer.seconds === 0} onClick={timer.start}>
            Start
          </RoundButton>
        )}
      </div>
    </div>
  );
}
