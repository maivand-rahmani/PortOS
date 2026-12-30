import type { TerminalExternalRequestDetail } from "@/shared/lib";
import { consumePendingTerminalExternalRequest } from "@/shared/lib";
import { subscribeToFileSystemChanges } from "@/shared/lib/fs/fs-events";
import { PERSISTED_FILE_PATHS } from "@/shared/lib/fs/fs-paths";
import { readJsonAtPath, writeJsonAtPath } from "@/shared/lib/fs/fs-actions";

const SESSION_HISTORY_LIMIT = 12;

type PersistedTerminalHistory = {
  recentCommands: string[];
};

export type TerminalEntry = {
  id: string;
  kind: "system" | "command" | "output" | "error";
  text: string;
};

export function createTerminalEntry(kind: TerminalEntry["kind"], text: string): TerminalEntry {
  return {
    id: crypto.randomUUID(),
    kind,
    text,
  };
}

export function createInitialTerminalHistory(processId: string) {
  return [
    createTerminalEntry("system", `PortOS terminal ${processId.slice(0, 6)}`),
    createTerminalEntry("system", "Type `help` to see available commands."),
  ];
}

export function buildCommandSuggestions(baseCommands: readonly string[], appIds: string[], value: string) {
  const allCommands = [...baseCommands, ...appIds.map((appId) => `open ${appId}`)];
  const query = value.trim().toLowerCase();

  if (!query) {
    return allCommands.slice(0, 6);
  }

  return allCommands.filter((item) => item.startsWith(query)).slice(0, 6);
}

export function pushCommandHistory(history: string[], command: string) {
  return [...history.filter((item) => item !== command), command].slice(-SESSION_HISTORY_LIMIT);
}

function normalizeRecentCommands(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as string[];
  }

  return value.map((entry) => String(entry).trim()).filter(Boolean).slice(-SESSION_HISTORY_LIMIT);
}

export async function loadRecentTerminalCommands() {
  const stored = await readJsonAtPath<PersistedTerminalHistory>(PERSISTED_FILE_PATHS.terminalHistory);

  return normalizeRecentCommands(stored?.recentCommands);
}

export async function saveRecentTerminalCommands(recentCommands: string[]) {
  await writeJsonAtPath(PERSISTED_FILE_PATHS.terminalHistory, {
    recentCommands: normalizeRecentCommands(recentCommands),
  });
}

export function subscribeToRecentTerminalCommands(onChange: () => void) {
  return subscribeToFileSystemChanges((detail) => {
    if (detail.path === PERSISTED_FILE_PATHS.terminalHistory) {
      onChange();
    }
  });
}

export function readPendingTerminalExternalRequest(windowId: string) {
  return consumePendingTerminalExternalRequest(windowId);
}

export function buildTerminalBridgeMessage(request: TerminalExternalRequestDetail) {
  const source = request.source ? ` from ${request.source}` : "";
  const mode = request.execute ? "auto-run" : "prefill";

  return `External ${mode}${source}: ${request.command}`;
}
