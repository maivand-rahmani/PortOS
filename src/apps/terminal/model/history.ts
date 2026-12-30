import { readJsonAtPath, writeJsonAtPath } from "@/processes/os/model/files/path-files";
import { PERSISTED_FILE_PATHS } from "@/shared/lib/fs/fs-paths";

const LIMIT = 200;

/** Command history, shared by every terminal and kept in the app's own folder. */
export async function loadHistory(): Promise<string[]> {
  const stored = await readJsonAtPath<{ recentCommands?: unknown }>(PERSISTED_FILE_PATHS.terminalHistory);

  return Array.isArray(stored?.recentCommands) ? stored.recentCommands.map(String).slice(-LIMIT) : [];
}

export const appendHistory = (history: string[], command: string) =>
  history.at(-1) === command ? history : [...history, command].slice(-LIMIT);

export async function saveHistory(recentCommands: string[]) {
  await writeJsonAtPath(PERSISTED_FILE_PATHS.terminalHistory, { recentCommands });
}

