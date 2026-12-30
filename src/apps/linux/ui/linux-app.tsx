"use client";

import "@xterm/xterm/css/xterm.css";

import { RefreshCw, RotateCcw } from "lucide-react";

import type { AppComponentProps } from "@/entities/app";
import { IconButton, Toolbar, ToolbarGroup, ToolbarTitle } from "@/shared/ui/mac";

import { useLinux } from "../model/use-linux";

const SUBTITLES = {
  starting: "Starting…",
  ready: "Your PortOS files are in /mnt/portos",
  failed: "Linux couldn't be downloaded",
};

export function LinuxApp({ windowId }: AppComponentProps) {
  const { screenRef, status, issues, restart, syncNow } = useLinux(windowId);

  return (
    <div className="flex h-full flex-col bg-[#1e1e1e]">
      <Toolbar inset>
        <ToolbarTitle title="Linux" subtitle={SUBTITLES[status]} />
        <ToolbarGroup>
          <IconButton label="Sync files now" onClick={syncNow}>
            <RefreshCw size={15} />
          </IconButton>
          <IconButton label="Restart Linux" onClick={restart}>
            <RotateCcw size={15} />
          </IconButton>
        </ToolbarGroup>
      </Toolbar>
      {issues.length ? (
        <ul role="status" className="max-h-20 shrink-0 overflow-auto bg-mac-content px-3 py-1 text-[11px] text-mac-secondary">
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
