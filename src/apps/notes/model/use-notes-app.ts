"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useOSStore } from "@/processes";
import { NOTES_EXTERNAL_REQUEST_EVENT, consumeNotesExternalRequest } from "@/shared/lib";

import {
  createNoteItem,
  duplicateNoteItem,
  noteExistsAtPath,
  readStoredNotes,
  saveNotes,
  subscribeToNotesDirectory,
  type NoteItem,
  updateNotePath,
  updateNoteTimestamp,
} from "./notes-storage";
import { applyNotesExternalRequest, type NotesExternalRequestDetail } from "./notes-external-request";

export type NoteView = "all" | "pinned" | "untagged";

export function useNotesApp(windowId: string) {
  const fsHydrated = useOSStore((state) => state.fsHydrated);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selectedView, setSelectedView] = useState<NoteView>("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState("Syncing with file system");
  const [notesHydrated, setNotesHydrated] = useState(false);

  useEffect(() => {
    if (!fsHydrated) {
      return;
    }

    let cancelled = false;

    const loadNotes = async () => {
      const storedNotes = await readStoredNotes();

      if (cancelled) {
        return;
      }

      setNotes(storedNotes);
      setActiveNoteId((current) => current ?? storedNotes[0]?.id ?? null);
      setNotesHydrated(true);
      setSaveStatus("Synced with file system");
    };

    void loadNotes();

    return () => {
      cancelled = true;
    };
  }, [fsHydrated]);

  useEffect(() => {
    if (!fsHydrated) {
      return;
    }

    return subscribeToNotesDirectory(() => {
      void (async () => {
        const storedNotes = await readStoredNotes();

        setNotes(storedNotes);
        setActiveNoteId((current) => {
          if (current && storedNotes.some((note) => note.id === current)) {
            return current;
          }

          return storedNotes[0]?.id ?? null;
        });
      })();
    });
  }, [fsHydrated]);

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

  const updateNotes = useCallback((updater: (current: NoteItem[]) => NoteItem[]) => {
    setNotes((current) => {
      const next = updater(current);

      if (notesHydrated) {
        void saveNotes(next);
        setSaveStatus("Synced with file system");
      }

      return next;
    });
  }, [notesHydrated]);

  const updateActiveNote = (updater: (note: NoteItem) => NoteItem, status = "Saved locally") => {
    if (!activeNote) {
      return;
    }

    updateNotes((current) =>
      current.map((note) => {
        if (note.id !== activeNote.id) {
          return note;
        }

        const updated = updateNoteTimestamp(updater(note));
        const shouldRefreshPath = updated.title !== note.title || !noteExistsAtPath(updated.path);

        return shouldRefreshPath ? updateNotePath(updated) : updated;
      }),
    );
    setSaveStatus(status);
  };

  const createNote = () => {
    const nextNote = createNoteItem(notes.length);

    updateNotes((current) => [nextNote, ...current]);
    setActiveNoteId(nextNote.id);
    setSaveStatus("Fresh page added");
  };

  const duplicateActiveNote = useCallback(() => {
    if (!activeNote) {
      return;
    }

    const nextNote = duplicateNoteItem(activeNote);

    updateNotes((current) => [nextNote, ...current]);
    setActiveNoteId(nextNote.id);
    setSaveStatus("Page duplicated");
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

    const remainingNotes = notes.filter((note) => note.id !== activeNote.id);
    const fallbackNotes = remainingNotes.length > 0 ? remainingNotes : [createNoteItem(0)];

    void saveNotes(fallbackNotes);
    setNotes(fallbackNotes);
    setActiveNoteId(fallbackNotes[0]?.id ?? null);
    setSaveStatus("Page removed");
  };

  useEffect(() => {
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

      setSaveStatus(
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
  }, [updateNotes, windowId]);

  useEffect(() => {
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
  }, [activeNote, duplicateActiveNote]);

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
