"use client";

import "@xterm/xterm/css/xterm.css";

import { useLinuxStatus } from "@/processes/os/sdk";

import { useLinuxConsole } from "../model/use-linux-console";

export function LinuxConsole({ windowId, visible }: { windowId: string; visible: boolean }) {
  const { screenRef, full } = useLinuxConsole(windowId, visible);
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
    </div>
  );
}
