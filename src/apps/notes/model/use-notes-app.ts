"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import {
  addWindowCleanup,
  files,
  useCloseGuard,
  useFileTree,
  useIsActiveWindow,
  useUnsavedWork,
} from "@/processes/os/sdk";
import { NOTES_EXTERNAL_REQUEST_EVENT, consumeNotesExternalRequest } from "@/shared/lib";

import { createNotesSaver } from "./notes-saver";
import {
  createNoteItem,
  duplicateNoteItem,
  readStoredNotes,
  type NoteItem,
  updateNoteTimestamp,
} from "./notes-storage";
import { applyNotesExternalRequest, type NotesExternalRequestDetail } from "./notes-external-request";

export type NoteView = "all" | "pinned" | "untagged";

export function useNotesApp(windowId: string) {
  const { ready: fsReady } = useFileTree();
  const isActiveWindow = useIsActiveWindow(windowId);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selectedView, setSelectedView] = useState<NoteView>("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [event, setEvent] = useState("Saved");
  const [notesHydrated, setNotesHydrated] = useState(false);
  const notesRef = useRef<NoteItem[]>([]);
  const [reloads, setReloads] = useState(0);
  const [saver] = useState(createNotesSaver);
  const saving = useSyncExternalStore(saver.subscribe, saver.getStatus, saver.getStatus);
  const saveStatus = saving.error ? `Couldn't save: ${saving.error}` : saving.unsaved ? "Saving…" : event;

  useUnsavedWork(windowId, saving.unsaved);
  useCloseGuard(windowId, () => saver.flush());
  useEffect(() => addWindowCleanup(windowId, () => void saver.flush()), [windowId, saver]);

  useEffect(() => {
    saver.onSaved((saved, previousId) => {
      const copied = saved.id !== previousId;

      // Only where the note lives on disk; the text on screen may be newer.
      notesRef.current = notesRef.current
        .filter((note) => !copied || note.id !== saved.id)
        .map((note) =>
          note.id === previousId
            ? { ...note, id: saved.id, title: copied ? saved.title : note.title, fileId: saved.fileId, version: saved.version }
            : note,
        );
      setNotes(notesRef.current);

      if (copied) {
        setActiveNoteId((current) => (current === previousId ? saved.id : current));
        // Brings back the other version, which kept the old id.
        setReloads((count) => count + 1);
      }
    });
  }, [saver]);

  const show = useCallback((next: NoteItem[]) => {
    notesRef.current = next;
    setNotes(next);
  }, []);

  useEffect(() => {
    if (!fsReady) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      const stored = await readStoredNotes();

      if (cancelled) {
        return;
      }

      // Notes with unsaved edits, and ones not saved yet, stay as they are on screen.
      const kept = new Map(saver.pendingNotes().map((note) => [note.id, note]));
      const merged = stored.map((note) => kept.get(note.id) ?? note);
      const unsaved = [...kept.values()].filter((note) => !merged.some((entry) => entry.id === note.id));
      const next = [...unsaved, ...merged];

      show(next.length ? next : [createNoteItem(0)]);
      setNotesHydrated(true);
    };

    const report = () => void load().catch((error: Error) => setEvent(`Couldn't load: ${error.message}`));

    report();

    const unsubscribe = files.subscribe(report);

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [fsReady, reloads, saver, show]);

  const availableTags = useMemo(
    () => Array.from(new Set(notes.flatMap((note) => note.tags))).sort((left, right) => left.localeCompare(right)),
    [notes],
  );

  const filteredNotes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const matching = notes.filter((note) => {
      const matchesQuery = !normalizedQuery
        ? true
        : [note.title, note.body, ...note.tags].some((value) => value.toLowerCase().includes(normalizedQuery));
      const matchesView =
        selectedView === "all"
          ? true
          : selectedView === "pinned"
            ? note.isPinned
            : note.tags.length === 0;
      const matchesTag = selectedTag ? note.tags.includes(selectedTag) : true;

      return matchesQuery && matchesView && matchesTag;
    });

    return [...matching].sort((left, right) => {
      if (left.isPinned !== right.isPinned) {
        return Number(right.isPinned) - Number(left.isPinned);
      }

      return right.updatedAt.localeCompare(left.updatedAt);
    });
  }, [notes, query, selectedTag, selectedView]);

  const selectedNoteId = filteredNotes.some((note) => note.id === activeNoteId)
    ? activeNoteId
    : filteredNotes[0]?.id ?? notes[0]?.id ?? null;

  const activeNote = useMemo(
    () => notes.find((note) => note.id === selectedNoteId) ?? notes[0] ?? null,
    [notes, selectedNoteId],
  );
  const pinnedCount = notes.filter((note) => note.isPinned).length;
  const untaggedCount = notes.filter((note) => note.tags.length === 0).length;

  const updateNotes = useCallback(
    (updater: (current: NoteItem[]) => NoteItem[]) => {
      if (!notesHydrated) {
        return;
      }

      const previous = notesRef.current;
      const next = updater(previous);
      const before = new Map(previous.map((note) => [note.id, note]));

      for (const note of next) {
        if (before.get(note.id) !== note) {
          saver.change(note, before.get(note.id));
        }

        before.delete(note.id);
      }

      before.forEach((note) => saver.remove(note));
      show(next);
    },
    [notesHydrated, saver, show],
  );

  const updateActiveNote = (updater: (note: NoteItem) => NoteItem, status = "Saved") => {
    if (!activeNote) {
      return;
    }

    updateNotes((current) =>
      current.map((note) => {
        return note.id === activeNote.id ? updateNoteTimestamp(updater(note)) : note;
      }),
    );
    setEvent(status);
  };

  const createNote = () => {
    const nextNote = createNoteItem(notes.length);

    updateNotes((current) => [nextNote, ...current]);
    setActiveNoteId(nextNote.id);
    setEvent("Fresh page added");
  };

  const duplicateActiveNote = useCallback(() => {
    if (!activeNote) {
      return;
    }

    const nextNote = duplicateNoteItem(activeNote);

    updateNotes((current) => [nextNote, ...current]);
    setActiveNoteId(nextNote.id);
    setEvent("Page duplicated");
  }, [activeNote, updateNotes]);

  const insertChecklistStarter = () => {
    if (!activeNote) {
      return;
    }

    const starter = ["- [ ] Capture next action", "- [ ] Add one follow-up detail", "- [ ] Mark complete when done"].join(
      "\n",
    );

    updateActiveNote(
      (note) => ({
        ...note,
        body: note.body.trim() ? `${note.body.trimEnd()}\n\n${starter}` : starter,
      }),
      "Checklist starter added",
    );
  };

  const deleteActiveNote = () => {
    if (!activeNote) {
      return;
    }

    updateNotes((current) => {
      const remaining = current.filter((note) => note.id !== activeNote.id);

      return remaining.length ? remaining : [createNoteItem(0)];
    });
    setActiveNoteId(null);
    setEvent("Moved to Trash");
  };

  useEffect(() => {
    if (!notesHydrated) {
      return;
    }

    const applyExternalRequest = (detail: NotesExternalRequestDetail | null) => {
      if (!detail) {
        return;
      }

      let nextActiveNoteId: string | null = null;

      updateNotes((current) => {
        const result = applyNotesExternalRequest(current, detail);

        nextActiveNoteId = detail.selectAfterWrite === false ? null : result.note.id;

        return result.notes;
      });

      if (nextActiveNoteId) {
        setActiveNoteId(nextActiveNoteId);
      }

      setEvent(
        detail.mode === "replace"
          ? `Replaced from ${detail.source ?? "external request"}`
          : detail.mode === "upsert"
          ? `Updated from ${detail.source ?? "external request"}`
          : `Added from ${detail.source ?? "external request"}`,
      );
    };

    const handleExternalRequest = (event: Event) => {
      const detail = (event as CustomEvent<NotesExternalRequestDetail>).detail;

      if (detail.targetWindowId && detail.targetWindowId !== windowId) {
        return;
      }

      applyExternalRequest(detail);
    };

    applyExternalRequest(consumeNotesExternalRequest(windowId));
    window.addEventListener(NOTES_EXTERNAL_REQUEST_EVENT, handleExternalRequest);

    return () => {
      window.removeEventListener(NOTES_EXTERNAL_REQUEST_EVENT, handleExternalRequest);
    };
  }, [notesHydrated, updateNotes, windowId]);

  useEffect(() => {
    if (!isActiveWindow) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) {
        return;
      }

      if (event.key.toLowerCase() !== "d" || !activeNote) {
        return;
      }

      const target = event.target;

      if (target instanceof HTMLElement) {
        const tagName = target.tagName.toLowerCase();

        if (tagName === "input" || tagName === "textarea" || target.isContentEditable) {
          return;
        }
      }

      event.preventDefault();
      duplicateActiveNote();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeNote, duplicateActiveNote, isActiveWindow]);

  return {
    notes,
    activeNote,
    availableTags,
    filteredNotes,
    pinnedCount,
    untaggedCount,
    query,
    setQuery,
    selectedView,
    setSelectedView,
    selectedTag,
    setSelectedTag,
    saveStatus,
    setActiveNoteId,
    updateActiveNote,
    createNote,
    duplicateActiveNote,
    deleteActiveNote,
    insertChecklistStarter,
  };
}
