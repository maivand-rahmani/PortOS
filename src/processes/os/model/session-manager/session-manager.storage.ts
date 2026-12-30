import { PERSISTED_FILE_PATHS } from "@/shared/lib/fs/fs-paths";
import { readJsonAtPath } from "../files/path-files";

import type { PersistedSessionState } from "./session-manager.types";

export async function loadPersistedSession(): Promise<PersistedSessionState | null> {
  return readJsonAtPath<PersistedSessionState>(PERSISTED_FILE_PATHS.sessionSnapshot);
}
