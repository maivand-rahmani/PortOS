"use client";

import { useState } from "react";
import { AppWindow, NotebookPen, OctagonX, SquareTerminal } from "lucide-react";

import type { AppComponentProps } from "@/entities/app";
import { IconButton, Segmented, Toolbar, ToolbarTitle } from "@/shared/ui/mac";

import { useSystemInfoController } from "../model/use-system-info-controller";
import { SystemInfoTable } from "./system-info-table";

type View = "processes" | "windows";

export function SystemInfoApp({ windowId }: AppComponentProps) {
  const [view, setView] = useState<View>("processes");
  const controller = useSystemInfoController({ windowId });
  const { content, selectedProcess, setSelectedProcessId } = controller;
  const { headlineStats, processRows, windowRows } = content;

  return (
    <div className="flex h-full flex-col">
      <Toolbar inset>
        <ToolbarTitle title="System Info" subtitle="Running in PortOS" />
        <IconButton
          label="Quit process"
          disabled={!selectedProcess?.isKillable}
          onClick={() => void controller.terminateSelectedTarget()}
        >
          <OctagonX className="h-4 w-4" />
        </IconButton>
        <IconButton label="Show window" disabled={!selectedProcess} onClick={() => void controller.spotlightSelectedTarget()}>
          <AppWindow className="h-4 w-4" />
        </IconButton>
        <IconButton
          label="Inspect in Terminal"
          disabled={!selectedProcess}
          onClick={() => void controller.sendSelectedTargetToTerminal()}
        >
          <SquareTerminal className="h-4 w-4" />
        </IconButton>
        <IconButton label="Save report to Notes" onClick={() => void controller.exportSelectedIncident()}>
          <NotebookPen className="h-4 w-4" />
        </IconButton>
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: "processes", label: "Processes" },
            { value: "windows", label: "Windows" },
          ]}
        />
      </Toolbar>

      <div className="min-h-0 flex-1 overflow-auto">
        {view === "processes" ? (
          <SystemInfoTable
            columns={["Process Name", "State", "Uptime", "Started"]}
            selectedId={selectedProcess?.id ?? null}
            onSelect={setSelectedProcessId}
            rows={processRows.map((process) => ({
              id: process.id,
              cells: [process.name, process.windowState, process.uptimeLabel, process.startedLabel],
            }))}
          />
        ) : (
          <SystemInfoTable
            columns={["Window", "State", "Size", "Layer"]}
            selectedId={controller.selectedWindow?.id ?? null}
            onSelect={(id) => {
              const target = windowRows.find((window) => window.id === id);

              if (target) {
                setSelectedProcessId(target.processId);
              }
            }}
            rows={windowRows.map((window) => ({
              id: window.id,
              cells: [window.title, window.state, window.sizeLabel, String(window.zIndex)],
            }))}
          />
        )}
      </div>

      <footer className="flex shrink-0 justify-center gap-6 border-t border-mac-separator bg-mac-toolbar py-1.5 text-[11px] text-mac-secondary">
        <span>Processes: {headlineStats.processCount}</span>
        <span>Windows: {headlineStats.windowCount}</span>
        <span>Apps: {headlineStats.activeAppCount}</span>
      </footer>
    </div>
  );
}
