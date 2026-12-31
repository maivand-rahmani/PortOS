"use client";

import "@xterm/xterm/css/xterm.css";

import { useDevice, useLinuxStatus } from "@/processes/os/sdk";

import { useLinuxConsole } from "../model/use-linux-console";
import { TerminalKeys } from "./terminal-keys";

const KEYS = [
  ["esc", "Escape", "\u001b"],
  ["tab", "Tab", "\t"],
  ["^C", "Control C", "\u0003"],
  ["^D", "Control D", "\u0004"],
  ["↑", "Up", "\u001b[A"],
  ["↓", "Down", "\u001b[B"],
  ["←", "Left", "\u001b[D"],
  ["→", "Right", "\u001b[C"],
  ["|", "Pipe", "|"],
] as const;

export function LinuxConsole({ windowId, visible }: { windowId: string; visible: boolean }) {
  const { screenRef, full, type } = useLinuxConsole(windowId, visible);
  const { isTouch } = useDevice();
  const phase = useLinuxStatus((status) => status.phase);
  const step = useLinuxStatus((status) => status.step);
  const issues = useLinuxStatus((status) => status.issues);
  const notice = full
    ? "Linux can run three terminals at once. Close one, then open this window again."
    : phase === "ready"
      ? null
      : step;

  return (
    <div className="flex h-full flex-col">
      {notice ? (
        <p role="status" className="shrink-0 px-2 py-1 text-[12px] text-[#a0a0a0]">
          {notice}
        </p>
      ) : null}
      {issues.length ? (
        <ul role="status" className="max-h-16 shrink-0 overflow-auto px-2 text-[11px] text-[#ffb457]">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      ) : null}
      <div className="min-h-0 flex-1 px-2 py-1">
        <div ref={screenRef} className="h-full overflow-hidden" />
      </div>
      {isTouch ? <TerminalKeys keys={KEYS.map(([label, name, text]) => ({ label, name, press: () => type(text) }))} /> : null}
    </div>
  );
}
