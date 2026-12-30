"use client";

import { useCallback, useMemo, useState } from "react";

import { useRunningApps } from "@/processes/os/sdk";

import {
  exportIncidentSnapshotToNotes,
  handoffRuntimeTargetToTerminal,
  spotlightRuntimeWindow,
  terminateRuntimeProcess,
} from "./system-info-actions";
import { buildSystemInfoContent } from "./content";
import type { RuntimeDiagnostic, SelectedRuntimeTarget } from "./types";

function resolveSelectedProcessId(
  requestedProcessId: string,
  processRows: ReturnType<typeof buildSystemInfoContent>["processRows"],
) {
  const requested = processRows.find((process) => process.id === requestedProcessId);

  return requested?.id ?? processRows[0]?.id ?? "";
}

function resolveSelectedDiagnosticId(
  currentDiagnosticId: string | null,
  diagnostics: RuntimeDiagnostic[],
) {
  if (currentDiagnosticId && diagnostics.some((item) => item.id === currentDiagnosticId)) {
    return currentDiagnosticId;
  }

  return diagnostics[0]?.id ?? "";
}

export function useSystemInfoController() {
  const { apps, processes, windows, activeWindowId, bootProgress } = useRunningApps();

  const content = useMemo(
    () =>
      buildSystemInfoContent({
        apps,
        processes,
        windows,
        activeWindowId,
        bootProgress,
      }),
    [activeWindowId, apps, bootProgress, processes, windows],
  );

  const [requestedProcessId, setSelectedProcessId] = useState(content.processRows[0]?.id ?? "");
  const [requestedDiagnosticId, setSelectedDiagnosticId] = useState(content.diagnostics[0]?.id ?? "");

  const selectedProcessId = useMemo(
    () => resolveSelectedProcessId(requestedProcessId, content.processRows),
    [content.processRows, requestedProcessId],
  );
  const selectedDiagnosticId = useMemo(
    () => resolveSelectedDiagnosticId(requestedDiagnosticId, content.diagnostics),
    [content.diagnostics, requestedDiagnosticId],
  );

  const selectedProcess = content.processRows.find((process) => process.id === selectedProcessId) ?? content.processRows[0] ?? null;
  const selectedWindow = content.windowRows.find((window) => window.processId === selectedProcess?.id) ?? null;
  const selectedDiagnostic =
    content.diagnostics.find((diagnostic) => diagnostic.id === selectedDiagnosticId) ?? content.diagnostics[0] ?? null;

  const selectedTarget: SelectedRuntimeTarget = useMemo(
    () => ({
      process: selectedProcess,
      window: selectedWindow,
    }),
    [selectedProcess, selectedWindow],
  );

  const spotlightSelectedTarget = useCallback(async () => {
    await spotlightRuntimeWindow(selectedTarget.window);
  }, [selectedTarget.window]);

  const sendSelectedTargetToTerminal = useCallback(async () => {
    await handoffRuntimeTargetToTerminal(selectedTarget);
  }, [selectedTarget]);

  const exportSelectedIncident = useCallback(async () => {
    await exportIncidentSnapshotToNotes(
      {
        apps,
        processes,
        windows,
        activeWindowId,
        bootProgress,
        content,
      },
      selectedDiagnostic,
      selectedTarget,
    );
  }, [activeWindowId, apps, bootProgress, content, processes, selectedDiagnostic, selectedTarget, windows]);

  const terminateSelectedTarget = useCallback(async () => {
    await terminateRuntimeProcess(selectedTarget.process);
  }, [selectedTarget.process]);

  return {
    content,
    selectedDiagnostic,
    selectedProcess,
    selectedProcessId,
    selectedTarget,
    selectedWindow,
    bootProgress,
    setSelectedDiagnosticId,
    setSelectedProcessId,
    exportSelectedIncident,
    sendSelectedTargetToTerminal,
    spotlightSelectedTarget,
    terminateSelectedTarget,
  };
}
