import { formatCountdown } from "../model/format-duration";
import type { useTimer } from "../model/use-timer";
import { RoundButton } from "./round-button";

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
    <div className="flex h-full flex-col items-center justify-center gap-8 p-5">
      {timer.isSet ? (
        <p role="timer" className="text-[72px] font-extralight tabular-nums">{formatCountdown(timer.remaining)}</p>
      ) : (
        <div className="flex gap-4">
          <DurationInput label="minutes" value={timer.minutes} max={999} onChange={timer.setMinutes} />
          <DurationInput label="seconds" value={timer.seconds} max={59} onChange={timer.setSeconds} />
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
