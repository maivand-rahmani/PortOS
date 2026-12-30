import { notify, toFsError } from "@/processes/os/sdk";

import { saveNote, trashNote, type NoteItem } from "./notes-storage";

const DELAY_MS = 400;

export type SaverStatus = { unsaved: boolean; error: string | null };

type Pending = { note: NoteItem; previousTitle: string };

/**
 * Saves edited notes, one write at a time. A note counts as saved only when the exact
 * text that was last typed is on disk.
 */
export function createNotesSaver() {
  let onSaved: (note: NoteItem) => void = () => {};
  const pending = new Map<string, Pending>();
  const listeners = new Set<() => void>();
  let status: SaverStatus = { unsaved: false, error: null };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queue: Promise<unknown> = Promise.resolve();

  const publish = (error: string | null) => {
    status = { unsaved: pending.size > 0, error };
    listeners.forEach((listener) => listener());
  };

  const writeAll = async () => {
    for (const [id, entry] of [...pending]) {
      try {
        const saved = await saveNote(entry.note, entry.previousTitle);
        const latest = pending.get(id);

        if (latest === entry) {
          pending.delete(id);
        } else if (latest) {
          // Typed during the write: the next pass writes it on top of this one.
          latest.note = { ...latest.note, fileId: saved.fileId, version: saved.version };
          latest.previousTitle = saved.title;
        }

        onSaved(saved);
        publish(null);
      } catch (error) {
        publish(toFsError(error).message);

        return false;
      }
    }

    return true;
  };

  const flush = () => {
    clearTimeout(timer);

    const result = queue.then(writeAll);

    queue = result.catch(() => {});

    return result.then((ok) => ok && pending.size === 0);
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getStatus: () => status,
    /** Who to tell where a note ended up on disk. */
    onSaved(listener: (note: NoteItem) => void) {
      onSaved = listener;
    },
    pending: (id: string) => pending.get(id)?.note,
    pendingNotes: () => [...pending.values()].map((entry) => entry.note),
    flush,

    change(note: NoteItem, previous?: NoteItem) {
      const waiting = pending.get(note.id);

      pending.set(note.id, {
        note: { ...note, fileId: waiting?.note.fileId ?? note.fileId, version: waiting?.note.version ?? note.version },
        previousTitle: waiting?.previousTitle ?? previous?.title ?? note.title,
      });
      publish(status.error);
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), DELAY_MS);
    },

    remove(note: NoteItem) {
      const latest = pending.get(note.id)?.note ?? note;

      pending.delete(note.id);
      publish(null);

      const result = queue.then(() => trashNote(latest));

      queue = result.catch((error: unknown) => {
        notify({ title: "Notes", body: toFsError(error).message, level: "warning", appId: "notes" });
      });
    },
  };
}
