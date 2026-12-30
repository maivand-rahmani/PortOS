"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";

import type { AppComponentProps } from "@/entities/app";
import { restartLinux, useWindowState } from "@/processes/os/sdk";
import { IconButton, Segmented, Toolbar, ToolbarGroup, ToolbarTitle } from "@/shared/ui/mac";

import { LinuxConsole } from "./linux-console";
import { PortOsShell } from "./portos-shell";

type Mode = "linux" | "portos";

const MODES = [
  { value: "linux", label: "Linux" },
  { value: "portos", label: "PortOS" },
] as const;

export function TerminalApp(props: AppComponentProps) {
  const [saved, save] = useWindowState<{ mode: Mode; prefill: string | null }>(props.windowId);
  const mode = saved.mode ?? "linux";
  // Each side starts when first shown and then keeps running while the other is in front.
  const [shown, setShown] = useState<Mode[]>([mode]);

  // A command suggested by another app is for the PortOS shell.
  if (saved.prefill && mode !== "portos") {
    save({ mode: "portos" });
  }

  if (!shown.includes(mode)) {
    setShown([...shown, mode]);
  }

  return (
    <div className="flex h-full flex-col bg-[#1e1e1e]">
      <Toolbar inset>
        <ToolbarTitle title="Terminal" subtitle={mode === "linux" ? "bash on PortOS Linux" : "Apps and windows"} />
        <Segmented<Mode> label="Shell" value={mode} options={MODES} onChange={(next) => save({ mode: next })} />
        {mode === "linux" ? (
          <ToolbarGroup>
            <IconButton label="Restart Linux" onClick={() => void restartLinux()}>
              <RotateCcw size={15} />
            </IconButton>
          </ToolbarGroup>
        ) : null}
      </Toolbar>
      <div className="min-h-0 flex-1">
        {shown.includes("linux") ? (
          <div className="h-full" hidden={mode !== "linux"}>
            <LinuxConsole windowId={props.windowId} visible={mode === "linux"} />
          </div>
        ) : null}
        {shown.includes("portos") ? (
          <div className="h-full" hidden={mode !== "portos"}>
            <PortOsShell {...props} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
