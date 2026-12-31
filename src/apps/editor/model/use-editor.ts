"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import {
  closeWindow,
  DIR_IDS,
  files,
  useCloseGuard,
  useFileTree,
  useUnsavedWork,
  useWindowState, useDevice } from "@/processes/os/sdk";

import { getDocumentSession } from "./document-sessions";
import {
  AUTO_SAVE_DELAY_MS,
  computeTextStats,
  detectEditorMode,
  MAX_UNDO_STACK,
  UNDO_DEBOUNCE_MS,
  type EditorDocument,
} from "./editor.types";

type History = { fileId: string | null; undo: string[]; redo: string[] };

export function useEditor(windowId: string) {
  const [{ fileId }, patchWindow] = useWindowState<{ fileId: string | null }>(windowId);
  const { ready } = useFileTree();
  const session = useMemo(() => getDocumentSession(windowId), [windowId]);
  const state = useSyncExternalStore(session.subscribe, session.getState, session.getState);
  const { file, content, problem } = state;
  const isDirty = file !== null && content !== state.savedContent;

  const [showPreview, setShowPreview] = useState<boolean | null>(null);
  const { isPhone: readsNarrow } = useDevice();
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [closeBlocked, setCloseBlocked] = useState(false);
  const [history, setHistory] = useState<History>({ fileId: null, undo: [], redo: [] });
  const [formatError, setFormatError] = useState<string | null>(null);
  const lastUndoAt = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // ── Which file ──────────────────────────────────────

  const openFile = useCallback((nodeId: string) => patchWindow({ fileId: nodeId }), [patchWindow]);

  useEffect(() => {
    if (!ready || !fileId) {
      return;
    }

    void session.open(fileId).then((opened) => {
      // The switch was refused: keep the window pointing at what it shows.
      const current = session.getState().file?.id;

      if (!opened && current) {
        patchWindow({ fileId: current });
      }
    });
  }, [ready, fileId, session, patchWindow]);

  // ── Saving ──────────────────────────────────────────

  const save = useCallback(() => session.save(), [session]);

  useEffect(() => {
    if (!autoSaveEnabled || !isDirty || problem) {
      return;
    }

    const timer = window.setTimeout(() => void session.save(), AUTO_SAVE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [autoSaveEnabled, isDirty, problem, content, session]);

  useUnsavedWork(windowId, isDirty);
  useCloseGuard(windowId, async () => {
    const saved = !session.isDirty() || (await session.save());

    setCloseBlocked(!saved);

    return saved;
  });

  // ── Editing and history ─────────────────────────────

  // History belongs to one file.
  const undoStack = history.fileId === file?.id ? history.undo : [];
  const redoStack = history.fileId === file?.id ? history.redo : [];

  const updateContent = useCallback(
    (next: string) => {
      const current = session.getState();

      if (!current.file) {
        return;
      }

      const now = Date.now();
      const startsNewStep = now - lastUndoAt.current > UNDO_DEBOUNCE_MS;
      const previous = current.content;
      const id = current.file.id;

      lastUndoAt.current = now;
      setHistory((entry) => {
        const undo = entry.fileId === id ? entry.undo : [];

        return {
          fileId: id,
          undo: startsNewStep || !undo.length ? [previous, ...undo].slice(0, MAX_UNDO_STACK) : undo,
          redo: [],
        };
      });
      session.edit(next);
    },
    [session],
  );

  const step = (from: "undo" | "redo") => {
    const source = from === "undo" ? undoStack : redoStack;

    if (!file || !source.length) {
      return;
    }

    const [next, ...rest] = source;
    const other = [content, ...(from === "undo" ? redoStack : undoStack)];

    setHistory({
      fileId: file.id,
      undo: from === "undo" ? rest : other,
      redo: from === "undo" ? other : rest,
    });
    lastUndoAt.current = 0;
    session.edit(next);
  };

  const undo = () => step("undo");
  const redo = () => step("redo");

  // ── The document as the views see it ────────────────

  const document: EditorDocument | null = file
    ? {
        nodeId: file.id,
        path: state.path as EditorDocument["path"],
        name: file.name,
        extension: file.extension,
        mode: detectEditorMode(file.extension),
        content,
        savedContent: state.savedContent,
        version: file.version,
      }
    : null;
  const mode = document?.mode;
  // Beside the text where it fits; on a phone, writing comes first.
  const previewShown = showPreview ?? (mode === "markdown" && !readsNarrow);

  const togglePreview = () => setShowPreview(!previewShown);

  const insertMarkdown = (before: string, after = "") => {
    const textarea = textareaRef.current;

    if (!textarea || !file) {
      return;
    }

    const { selectionStart: start, selectionEnd: end } = textarea;
    const selected = content.slice(start, end);
    const replacement = `${before}${selected}${after}`;

    updateContent(content.slice(0, start) + replacement + content.slice(end));

    requestAnimationFrame(() => {
      const cursor = selected ? start + replacement.length : start + before.length;

      textarea.focus();
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey)) {
      return;
    }

    const key = event.key.toLowerCase();
    const action =
      key === "s"
        ? () => void save()
        : key === "z"
          ? event.shiftKey
            ? redo
            : undo
          : key === "y"
            ? redo
            : mode === "markdown" && key === "p"
              ? togglePreview
              : mode === "markdown" && key === "b"
                ? () => insertMarkdown("**", "**")
                : mode === "markdown" && key === "i"
                  ? () => insertMarkdown("*", "*")
                  : null;

    if (action) {
      // The canvas and the app frame both listen; act once.
      event.preventDefault();
      event.stopPropagation();
      action();
    }
  };

  // ── JSON ────────────────────────────────────────────

  const validateJSON = useMemo(() => {
    if (mode !== "json") {
      return null;
    }

    try {
      JSON.parse(content);

      return { valid: true, error: null };
    } catch (error) {
      return { valid: false, error: error instanceof SyntaxError ? error.message : "Invalid JSON" };
    }
  }, [mode, content]);

  const formatJSON = () => {
    try {
      updateContent(JSON.stringify(JSON.parse(content), null, 2));
      setFormatError(null);
    } catch {
      setFormatError("Invalid JSON, so it can't be formatted.");
    }
  };

  return {
    document,
    fsHydrated: ready,
    isLoading: state.loading,
    isSaving: state.saving,
    isDirty,
    problem,
    closeBlocked: closeBlocked && isDirty,
    showPreview: previewShown,
    autoSaveEnabled,
    lastSavedAt: state.lastSavedAt,
    error: state.error ?? formatError,
    ...computeTextStats(content),
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    validateJSON,
    textareaRef,

    openFile,
    updateContent,
    save,
    undo,
    redo,
    togglePreview,
    toggleAutoSave: () => setAutoSaveEnabled((enabled) => !enabled),
    formatJSON,
    clearError: () => {
      setFormatError(null);
      session.clearError();
    },
    handleKeyDown,

    reload: () => void session.reload(),
    overwrite: () => void session.overwrite(),
    restore: () => {
      if (file) {
        void files.restore(file.id);
      }
    },
    saveCopy: () => {
      void session.saveCopy(DIR_IDS.documents).then((id) => {
        if (id) {
          patchWindow({ fileId: id });
        }
      });
    },
    closeAnyway: () => {
      session.discard();
      closeWindow(windowId);
    },

    insertBold: () => insertMarkdown("**", "**"),
    insertItalic: () => insertMarkdown("*", "*"),
    insertHeading: () => insertMarkdown("## "),
    insertCode: () => insertMarkdown("`", "`"),
    insertLink: () => insertMarkdown("[", "](url)"),
    insertList: () => insertMarkdown("- "),
    insertOrderedList: () => insertMarkdown("1. "),
    insertQuote: () => insertMarkdown("> "),
  };
}
