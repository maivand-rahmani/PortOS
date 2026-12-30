import type { StateCreator } from "zustand";
import type { OSStore } from "../store.types";
import { files, toFsError } from "../../files";
import {
  beginFileDragModel,
  endFileDragModel,
  fileDragManagerInitialState,
  setFileDropTargetModel,
  updateFileDragModel,
} from "../../file-drag-manager";
import {
  createFileSystemManagerModel,
  hydrateFileSystemModel,
  setCutModel,
  setCopyModel,
  clearClipboardModel,
  searchNodesModel,
  setSearchQueryModel,
  setSearchResultsModel,
  clearSearchModel,
} from "../../file-system";

export type FileSystemSlice = Pick<
  OSStore,
  | "fsNodes"
  | "fsNodeMap"
  | "fsChildMap"
  | "fsHydrated"
  | "fsClipboard"
  | "fsSearchQuery"
  | "fsSearchResults"
  | "fileDragState"
  | "fileDropTarget"
  | "hydrateFileSystem"
  | "fsCreateFile"
  | "fsCreateDirectory"
  | "fsReadContent"
  | "fsDeleteNode"
  | "fsRestoreNode"
  | "fsEmptyTrash"
  | "fsRenameNode"
  | "fsMoveNode"
  | "fsCopyNode"
  | "fsSearch"
  | "fsClearSearch"
  | "fsCut"
  | "fsCopy"
  | "fsPaste"
  | "fsClearClipboard"
  | "beginFileDrag"
  | "updateFileDrag"
  | "setFileDropTarget"
  | "endFileDrag"
>;

/**
 * The store mirrors the file service so that React can render the tree. Changes go to
 * the service; the mirror is refreshed from it, including for changes from other tabs.
 */
export const createFileSystemSlice: StateCreator<OSStore, [], [], FileSystemSlice> = (set, get) => {
  let subscribed = false;

  const refresh = async () => {
    const nodes = await files.snapshot();

    set((state) => hydrateFileSystemModel(state, nodes));
  };

  const report = (error: unknown) => {
    get().pushNotification({
      title: "Files",
      body: toFsError(error).message,
      level: "warning",
      appId: "system",
    });
  };

  /** Desktop and Finder actions report failures as notifications. */
  const attempt = async <T>(action: () => Promise<T>): Promise<T | null> => {
    try {
      return await action();
    } catch (error) {
      report(error);

      return null;
    }
  };

  return {
    ...createFileSystemManagerModel(),
    ...fileDragManagerInitialState,

    hydrateFileSystem: async () => {
      if (typeof window === "undefined") {
        return;
      }

      if (!subscribed) {
        subscribed = true;
        files.subscribe(refresh);
      }

      try {
        await files.init();
        await refresh();
      } catch (error) {
        set({ fsHydrated: true });
        report(error);
      }

      if (!(await files.isPersistent())) {
        report(new Error("This browser blocks storage. Files will be lost on reload."));
      }
    },

    fsCreateFile: (parentId, name, content) =>
      attempt(() => files.createFile(parentId, name, content, "rename")),
    fsCreateDirectory: (parentId, name) =>
      attempt(() => files.createDirectory(parentId, name, "rename")),
    fsReadContent: async (nodeId) =>
      (await attempt(() => files.readText(nodeId)))?.content ?? null,

    // Deleting goes to the Trash first. Deleting something already there is final.
    fsDeleteNode: async (nodeId) => {
      await attempt(async () => {
        if (await files.isTrashed(nodeId)) {
          await files.remove(nodeId);
        } else {
          await files.trash(nodeId);
        }
      });
    },
    fsRestoreNode: async (nodeId) => {
      await attempt(() => files.restore(nodeId));
    },
    fsEmptyTrash: async () => {
      await attempt(() => files.emptyTrash());
    },
    fsRenameNode: async (nodeId, newName) => {
      await attempt(() => files.rename(nodeId, newName, "rename"));
    },
    fsMoveNode: async (nodeId, newParentId) => {
      await attempt(() => files.move(nodeId, newParentId, { onConflict: "rename" }));
    },
    fsCopyNode: (nodeId, newParentId) =>
      attempt(() => files.copy(nodeId, newParentId, { onConflict: "rename" })),

    fsSearch: (query) => {
      const nextState = setSearchQueryModel(get(), query);
      const results = searchNodesModel(nextState, query);
      const withResults = setSearchResultsModel(nextState, results);

      set({
        fsSearchQuery: withResults.fsSearchQuery,
        fsSearchResults: withResults.fsSearchResults,
      });
    },

    fsClearSearch: () => {
      const nextState = clearSearchModel(get());

      set({
        fsSearchQuery: nextState.fsSearchQuery,
        fsSearchResults: nextState.fsSearchResults,
      });
    },

    fsCut: (nodeIds) => set({ fsClipboard: setCutModel(get(), nodeIds).fsClipboard }),
    fsCopy: (nodeIds) => set({ fsClipboard: setCopyModel(get(), nodeIds).fsClipboard }),

    fsPaste: async (targetParentId) => {
      const clipboard = get().fsClipboard;

      if (!clipboard || clipboard.nodeIds.length === 0) {
        return;
      }

      const paste = clipboard.operation === "copy" ? get().fsCopyNode : get().fsMoveNode;

      for (const nodeId of clipboard.nodeIds) {
        await paste(nodeId, targetParentId);
      }

      if (clipboard.operation === "cut") {
        set({ fsClipboard: null });
      }
    },

    fsClearClipboard: () => set({ fsClipboard: clearClipboardModel(get()).fsClipboard }),

    beginFileDrag: (nodeId, pointer) => {
      const next = beginFileDragModel(get(), { nodeId, pointer });

      set({
        fileDragState: next.fileDragState,
        fileDropTarget: next.fileDropTarget,
      });
    },

    updateFileDrag: (pointer) => {
      set({ fileDragState: updateFileDragModel(get(), pointer).fileDragState });
    },

    setFileDropTarget: (target) => {
      set({ fileDropTarget: setFileDropTargetModel(get(), target).fileDropTarget });
    },

    endFileDrag: () => {
      const next = endFileDragModel();

      set({
        fileDragState: next.fileDragState,
        fileDropTarget: next.fileDropTarget,
      });
    },
  };
};
