import { addWindowCleanup, files, notify } from "@/processes/os/sdk";

import { createDocumentSession, type DocumentSession } from "./document-session";

// Kept outside React, so that a crashed and retried editor still has its unsaved text.
const sessions = new Map<string, DocumentSession>();

export function getDocumentSession(windowId: string) {
  let session = sessions.get(windowId);

  if (!session) {
    const created = createDocumentSession(files);
    const unsubscribe = files.subscribe(() => void created.refresh());

    addWindowCleanup(windowId, () => {
      unsubscribe();
      sessions.delete(windowId);

      // Force quit skips the close guard, so this is the last chance to keep the edits.
      if (created.isDirty()) {
        void created.save().then((saved) => {
          if (!saved) {
            notify({
              title: "Editor",
              body: `Unsaved changes to ${created.getState().file?.name} were lost.`,
              level: "warning",
              appId: "editor",
            });
          }
        });
      }
    });

    sessions.set(windowId, created);
    session = created;
  }

  return session;
}
