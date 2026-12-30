import type { FileNode } from "../../../entities/file-system";
import type { FsError } from "../../../processes/os/model/files/errors";
import type { FileService } from "../../../processes/os/model/files/file-service";

/**
 * Why the file on disk and the open buffer can't simply be saved:
 * - conflict: someone else saved while there were unsaved edits
 * - trashed: the file is in the Trash
 * - deleted: the file is gone for good
 */
export type DocumentProblem = "conflict" | "trashed" | "deleted" | null;

export type DocumentState = {
  file: FileNode | null;
  path: string;
  /** What is in the editor. */
  content: string;
  /** What the last save or load put on disk, at version `file.version`. */
  savedContent: string;
  problem: DocumentProblem;
  loading: boolean;
  saving: boolean;
  lastSavedAt: string | null;
  error: string | null;
};

const EMPTY: DocumentState = {
  file: null,
  path: "",
  content: "",
  savedContent: "",
  problem: null,
  loading: false,
  saving: false,
  lastSavedAt: null,
  error: null,
};

/** One open document. Loading, saving and reacting to outside changes happen one at a time. */
export function createDocumentSession(files: FileService) {
  let state = EMPTY;
  let queue: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  const set = (patch: Partial<DocumentState>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
    const result = queue.then(task);

    queue = result.catch(() => {});

    return result;
  };

  const isDirty = () => state.file !== null && state.content !== state.savedContent;

  const adopt = async (id: string) => {
    const { node, content, trashed } = await files.readText(id);

    set({
      file: node,
      path: (await files.pathOf(id)) ?? "",
      content,
      savedContent: content,
      problem: trashed ? "trashed" : null,
      loading: false,
      error: null,
    });
  };

  const writeBuffer = async () => {
    if (!isDirty()) {
      return true;
    }

    if (state.problem) {
      return false;
    }

    const { file, content } = state;

    set({ saving: true, error: null });

    try {
      const node = await files.write(file!.id, content, { expectedVersion: file!.version });

      // Edits made while this was being written are still unsaved.
      set({ file: node, savedContent: content, saving: false, lastSavedAt: new Date().toISOString() });

      return state.content === content;
    } catch (error) {
      const { code, message } = error as FsError;

      set({
        saving: false,
        problem: code === "conflict" ? "conflict" : code === "not-found" ? "deleted" : null,
        error: code === "conflict" || code === "not-found" ? null : message,
      });

      return false;
    }
  };

  const reconcile = async () => {
    const { file } = state;

    if (!file) {
      return;
    }

    try {
      const { node, content, trashed } = await files.readText(file.id);
      const path = (await files.pathOf(file.id)) ?? state.path;
      const changed = node.version !== state.file!.version;

      if (changed && isDirty() && content !== state.content) {
        // Both sides have edits. The person decides which to keep.
        set({ path, problem: "conflict" });
      } else {
        set({
          file: node,
          path,
          ...(changed ? { content, savedContent: content } : {}),
          problem: trashed ? "trashed" : null,
        });
      }
    } catch (error) {
      if ((error as FsError).code === "not-found") {
        set({ problem: "deleted" });
      } else {
        set({ error: (error as Error).message });
      }
    }
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getState: () => state,
    isDirty,

    /**
     * Shows another file. Unsaved edits are saved first; when that fails the current
     * document stays and this resolves to false.
     */
    open: (id: string) =>
      enqueue(async () => {
        if (state.file?.id === id) {
          return true;
        }

        if (!(await writeBuffer())) {
          set({ error: "Save or discard this document before opening another one." });

          return false;
        }

        set({ loading: true, error: null });

        try {
          await adopt(id);
          set({ lastSavedAt: null });
        } catch (error) {
          set({ ...EMPTY, error: (error as Error).message });
        }

        return true;
      }),

    edit(content: string) {
      set({ content });
    },

    /** True when everything in the buffer is on disk. */
    save: () => enqueue(writeBuffer),

    /** Call after any file change. */
    refresh: () => enqueue(reconcile),

    /** Drops the unsaved edits and shows what is on disk. */
    reload: () =>
      enqueue(async () => {
        if (state.file) {
          await adopt(state.file.id);
        }
      }),

    /** Resolves a conflict in favor of the editor. */
    overwrite: () =>
      enqueue(async () => {
        if (!state.file) {
          return false;
        }

        const { node, content, trashed } = await files.readText(state.file.id);

        set({ file: node, savedContent: content, problem: trashed ? "trashed" : null });

        return writeBuffer();
      }),

    /** Saves the buffer as a new file in Documents and continues there. */
    saveCopy: (folderId: string) =>
      enqueue(async () => {
        if (!state.file) {
          return null;
        }

        const { content } = state;

        try {
          const node = await files.createFile(folderId, state.file.name, content, "rename");

          // Typing goes on during the write: keep the buffer, which may now be newer.
          set({
            file: node,
            path: (await files.pathOf(node.id)) ?? "",
            savedContent: content,
            problem: null,
            error: null,
            lastSavedAt: new Date().toISOString(),
          });

          return node.id;
        } catch (error) {
          set({ error: (error as Error).message });

          return null;
        }
      }),

    discard() {
      set({ content: state.savedContent, problem: null, error: null });
    },

    clearError() {
      set({ error: null });
    },
  };
}

export type DocumentSession = ReturnType<typeof createDocumentSession>;
