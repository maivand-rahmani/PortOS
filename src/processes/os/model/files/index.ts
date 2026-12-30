import { createFileService, type FsChange } from "./file-service";
import { createIdbStorage } from "./idb-storage";

export { DIR_IDS, PROTECTED_IDS } from "./defaults";
export { FsError, toFsError, type FsErrorCode } from "./errors";
export type { ConflictPolicy, FileService, FsChange, FsChangeType } from "./file-service";

function createChannel() {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }

  const channel = new BroadcastChannel("portos-fs-changes");

  return {
    postMessage: (change: FsChange) => channel.postMessage(change),
    set onmessage(handler: ((event: { data: FsChange }) => void) | null) {
      channel.onmessage = handler;
    },
    get onmessage() {
      return channel.onmessage as ((event: { data: FsChange }) => void) | null;
    },
  };
}

/** The one filesystem that the desktop, every app and the shell share. */
export const files = createFileService(createIdbStorage(), createChannel());
