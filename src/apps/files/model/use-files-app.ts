"use client";

import { useCallback, useMemo, useState } from "react";

import { useOSStore } from "@/processes";
import type {
  AbsolutePath,
  FileSystemNode,
} from "@/entities/file-system";
import {
  getNodePath,
  getAncestors,
  getChildrenModel,
  getRootNodesModel,
} from "@/processes/os/model/file-system";
import { openNode as openNodeInItsApp, useWindowState } from "@/processes/os/sdk";

// ── Types ───────────────────────────────────────────────

export type FilesViewMode = "grid" | "list";
export type FilesSortKey = "name" | "updated" | "size" | "type";
export type FilesSortDirection = "asc" | "desc";

export type FilesSortConfig = {
  key: FilesSortKey;
  direction: FilesSortDirection;
};

export type FilesAppState = {
  currentDirId: string | null;
  currentPath: AbsolutePath;
  backStack: (string | null)[];
  forwardStack: (string | null)[];
  viewMode: FilesViewMode;
  sortConfig: FilesSortConfig;
  selectedNodeIds: Set<string>;
  renamingNodeId: string | null;
  renameValue: string;
  searchQuery: string;
  isSearching: boolean;
  previewNodeId: string | null;
  showHidden: boolean;
  contextMenu: {
    x: number;
    y: number;
    nodeId: string | null;
  } | null;
};

// ── Sorting ─────────────────────────────────────────────

function sortNodes(
  nodes: FileSystemNode[],
  config: FilesSortConfig,
): FileSystemNode[] {
  const dirs = nodes.filter((n) => n.type === "directory");
  const files = nodes.filter((n) => n.type === "file");

  const compare = (a: FileSystemNode, b: FileSystemNode): number => {
    let result = 0;

    switch (config.key) {
      case "name":
        result = a.name.localeCompare(b.name);
        break;
      case "updated":
        result = a.updatedAt.localeCompare(b.updatedAt);
        break;
      case "size":
        result =
          (a.type === "file" ? a.size : 0) -
          (b.type === "file" ? b.size : 0);
        break;
      case "type":
        result =
          (a.type === "file" ? a.extension : "").localeCompare(
            b.type === "file" ? b.extension : "",
          );
        break;
    }

    return config.direction === "asc" ? result : -result;
  };

  return [...dirs.sort(compare), ...files.sort(compare)];
}

// ── Hook ────────────────────────────────────────────────

const ROOT_DIR_IDS = [
  "dir-desktop",
  "dir-documents",
  "dir-downloads",
  "dir-templates",
  "dir-trash",
  "dir-system",
];

export function useFilesApp(windowId: string) {
  const fsNodes = useOSStore((s) => s.fsNodes);
  const fsNodeMap = useOSStore((s) => s.fsNodeMap);
  const fsChildMap = useOSStore((s) => s.fsChildMap);
  const fsHydrated = useOSStore((s) => s.fsHydrated);
  const fsClipboard = useOSStore((s) => s.fsClipboard);
  const fsSearchResults = useOSStore((s) => s.fsSearchResults);

  const fsCreateFile = useOSStore((s) => s.fsCreateFile);
  const fsCreateDirectory = useOSStore((s) => s.fsCreateDirectory);
  const fsReadContent = useOSStore((s) => s.fsReadContent);
  const fsRestoreNode = useOSStore((s) => s.fsRestoreNode);
  const fsEmptyTrash = useOSStore((s) => s.fsEmptyTrash);
  const fsDeleteNode = useOSStore((s) => s.fsDeleteNode);
  const fsRenameNode = useOSStore((s) => s.fsRenameNode);
  const fsMoveNode = useOSStore((s) => s.fsMoveNode);
  const fsSearch = useOSStore((s) => s.fsSearch);
  const fsClearSearch = useOSStore((s) => s.fsClearSearch);
  const fsCut = useOSStore((s) => s.fsCut);
  const fsCopy = useOSStore((s) => s.fsCopy);
  const fsPaste = useOSStore((s) => s.fsPaste);
  const beginFileDrag = useOSStore((s) => s.beginFileDrag);

  const [saved, patchWindow] = useWindowState<{
    directoryId: string | null;
    selectedId: string | null;
    previewId: string | null;
  }>(windowId);
  const [local, setState] = useState<Omit<FilesAppState, "currentDirId" | "currentPath">>({
    backStack: [],
    forwardStack: [],
    viewMode: "grid",
    sortConfig: { key: "name", direction: "asc" },
    selectedNodeIds: new Set(),
    renamingNodeId: null,
    renameValue: "",
    searchQuery: "",
    isSearching: false,
    previewNodeId: null,
    showHidden: false,
    contextMenu: null,
  });
  // A folder that was deleted elsewhere falls back to the top level.
  const currentDirId = saved.directoryId && fsNodeMap[saved.directoryId] ? saved.directoryId : null;
  const state: FilesAppState = {
    ...local,
    currentDirId,
    currentPath: currentDirId ? getNodePath(currentDirId, fsNodeMap) : "/",
  };
  const inTrash = state.currentPath === "/Trash" || state.currentPath.startsWith("/Trash/");

  // "Show this file" requests arrive through the window state.
  const [shown, setShown] = useState<{ selectedId?: string | null; previewId?: string | null }>({});

  if (shown.selectedId !== saved.selectedId || shown.previewId !== saved.previewId) {
    setShown({ selectedId: saved.selectedId, previewId: saved.previewId });
    setState((prev) => ({
      ...prev,
      selectedNodeIds: new Set(saved.selectedId ? [saved.selectedId] : []),
      previewNodeId: saved.previewId ?? null,
    }));
  }

  // ── Computed values ─────────────────────────────────

  const currentChildren = useMemo(() => {
    if (!fsHydrated) {
      return [];
    }

    if (state.currentDirId === null) {
      // Show root directories
      return getRootNodesModel({ fsNodes, fsNodeMap, fsChildMap } as Parameters<typeof getRootNodesModel>[0]);
    }

    return getChildrenModel(
      { fsNodes, fsNodeMap, fsChildMap } as Parameters<typeof getChildrenModel>[0],
      state.currentDirId,
    );
  }, [fsHydrated, fsNodes, fsNodeMap, fsChildMap, state.currentDirId]);

  const visibleChildren = useMemo(() => {
    let filtered = currentChildren;
    const isSystemPath =
      state.currentPath === "/System" || state.currentPath.startsWith("/System/");
    const shouldShowHidden = state.showHidden || isSystemPath;

    if (!shouldShowHidden) {
      filtered = filtered.filter((n) => !n.isHidden);
    }

    return sortNodes(filtered, state.sortConfig);
  }, [currentChildren, state.currentPath, state.showHidden, state.sortConfig]);

  const breadcrumbTrail = useMemo(() => {
    if (!state.currentDirId || !fsNodeMap[state.currentDirId]) {
      return [];
    }

    const ancestors = getAncestors(state.currentDirId, fsNodeMap);
    const current = fsNodeMap[state.currentDirId];

    return [...ancestors, current];
  }, [state.currentDirId, fsNodeMap]);

  const sidebarRoots = useMemo(() => {
    if (!fsHydrated) {
      return [];
    }

    return ROOT_DIR_IDS
      .map((id) => fsNodeMap[id])
      .filter((n): n is FileSystemNode => n !== undefined);
  }, [fsHydrated, fsNodeMap]);

  const previewNode = useMemo(() => {
    if (!state.previewNodeId) {
      return null;
    }

    return fsNodeMap[state.previewNodeId] ?? null;
  }, [state.previewNodeId, fsNodeMap]);

  const selectedNodes = useMemo(
    () => Array.from(state.selectedNodeIds).map((id) => fsNodeMap[id]).filter((node): node is FileSystemNode => Boolean(node)),
    [fsNodeMap, state.selectedNodeIds],
  );

  // ── Navigation ──────────────────────────────────────

  // Moves to a folder. History is only recorded for user navigation, so that
  // Back and Forward can replay it without adding new entries.
  const showDirectory = useCallback(
    (nodeId: string | null, history: "push" | "back" | "forward") => {
      if (nodeId !== null && fsNodeMap[nodeId]?.type !== "directory") {
        return;
      }

      if (history === "push" && nodeId === currentDirId) {
        return;
      }

      patchWindow({ directoryId: nodeId, selectedId: null, previewId: null });
      setState((prev) => ({
        ...prev,
        ...(history === "push"
          ? { backStack: [...prev.backStack, currentDirId], forwardStack: [] }
          : history === "back"
            ? { backStack: prev.backStack.slice(0, -1), forwardStack: [...prev.forwardStack, currentDirId] }
            : { backStack: [...prev.backStack, currentDirId], forwardStack: prev.forwardStack.slice(0, -1) }),
        selectedNodeIds: new Set<string>(),
        renamingNodeId: null,
        previewNodeId: null,
        contextMenu: null,
      }));
    },
    [currentDirId, fsNodeMap, patchWindow],
  );

  const navigateTo = useCallback(
    (nodeId: string | null) => showDirectory(nodeId, "push"),
    [showDirectory],
  );

  const goBack = useCallback(() => {
    const target = state.backStack.at(-1);

    if (target !== undefined) {
      showDirectory(target, "back");
    }
  }, [showDirectory, state.backStack]);

  const goForward = useCallback(() => {
    const target = state.forwardStack.at(-1);

    if (target !== undefined) {
      showDirectory(target, "forward");
    }
  }, [showDirectory, state.forwardStack]);

  const navigateUp = useCallback(() => {
    if (state.currentDirId === null) {
      return;
    }

    const current = fsNodeMap[state.currentDirId];

    if (!current) {
      return;
    }

    navigateTo(current.parentId);
  }, [state.currentDirId, fsNodeMap, navigateTo]);

  const openNode = useCallback(
    (nodeId: string) => {
      if (fsNodeMap[nodeId]?.type === "directory") {
        navigateTo(nodeId);
      } else {
        void openNodeInItsApp(nodeId);
      }
    },
    [fsNodeMap, navigateTo],
  );

  // ── Selection ───────────────────────────────────────

  const selectNode = useCallback(
    (nodeId: string, additive = false) => {
      setState((prev) => {
        const next = new Set(additive ? prev.selectedNodeIds : []);

        if (next.has(nodeId) && additive) {
          next.delete(nodeId);
        } else {
          next.add(nodeId);
        }

        return { ...prev, selectedNodeIds: next, contextMenu: null };
      });
    },
    [],
  );

  const selectAll = useCallback(() => {
    setState((prev) => ({
      ...prev,
      selectedNodeIds: new Set(visibleChildren.map((n) => n.id)),
    }));
  }, [visibleChildren]);

  const clearSelection = useCallback(() => {
    setState((prev) => ({
      ...prev,
      selectedNodeIds: new Set(),
      contextMenu: null,
    }));
  }, []);

  const handleItemPointerDown = useCallback(
    (nodeId: string, event: React.PointerEvent) => {
      if (event.button !== 0) {
        return;
      }

      const node = fsNodeMap[nodeId];

      if (!node || node.type !== "file") {
        return;
      }

      const startX = event.clientX;
      const startY = event.clientY;
      const dragThreshold = 6;
      let dragStarted = false;

      const handlePointerMove = (moveEvent: PointerEvent) => {
        if (dragStarted) {
          return;
        }

        const distance = Math.hypot(
          moveEvent.clientX - startX,
          moveEvent.clientY - startY,
        );

        if (distance < dragThreshold) {
          return;
        }

        dragStarted = true;
        beginFileDrag(nodeId, {
          x: moveEvent.clientX,
          y: moveEvent.clientY,
        });
        cleanup();
      };

      const handlePointerUp = () => {
        cleanup();
      };

      const cleanup = () => {
        window.removeEventListener("pointermove", handlePointerMove, true);
        window.removeEventListener("pointerup", handlePointerUp, true);
      };

      window.addEventListener("pointermove", handlePointerMove, true);
      window.addEventListener("pointerup", handlePointerUp, true);
    },
    [beginFileDrag, fsNodeMap],
  );

  // ── CRUD Operations ─────────────────────────────────

  const createNewFile = useCallback(async () => {
    const parentId = state.currentDirId;

    if (!parentId) {
      return;
    }

    const node = await fsCreateFile(parentId, "untitled.txt", "");

    if (node) {
      setState((prev) => ({
        ...prev,
        renamingNodeId: node.id,
        renameValue: node.name,
        selectedNodeIds: new Set([node.id]),
      }));
    }
  }, [state.currentDirId, fsCreateFile]);

  const createNewFolder = useCallback(async () => {
    const parentId = state.currentDirId;

    if (!parentId) {
      return;
    }

    const node = await fsCreateDirectory(parentId, "New Folder");

    if (node) {
      setState((prev) => ({
        ...prev,
        renamingNodeId: node.id,
        renameValue: node.name,
        selectedNodeIds: new Set([node.id]),
      }));
    }
  }, [state.currentDirId, fsCreateDirectory]);

  const deleteSelected = useCallback(async () => {
    const ids = Array.from(state.selectedNodeIds);

    for (const id of ids) {
      await fsDeleteNode(id);
    }

    setState((prev) => ({
      ...prev,
      selectedNodeIds: new Set(),
      previewNodeId:
        prev.previewNodeId && ids.includes(prev.previewNodeId)
          ? null
          : prev.previewNodeId,
    }));
  }, [state.selectedNodeIds, fsDeleteNode]);

  const startRename = useCallback(
    (nodeId: string) => {
      const node = fsNodeMap[nodeId];

      if (!node) {
        return;
      }

      setState((prev) => ({
        ...prev,
        renamingNodeId: nodeId,
        renameValue: node.name,
      }));
    },
    [fsNodeMap],
  );

  const commitRename = useCallback(async () => {
    if (!state.renamingNodeId || !state.renameValue.trim()) {
      setState((prev) => ({
        ...prev,
        renamingNodeId: null,
        renameValue: "",
      }));

      return;
    }

    await fsRenameNode(state.renamingNodeId, state.renameValue.trim());

    setState((prev) => ({
      ...prev,
      renamingNodeId: null,
      renameValue: "",
    }));
  }, [state.renamingNodeId, state.renameValue, fsRenameNode]);

  const cancelRename = useCallback(() => {
    setState((prev) => ({
      ...prev,
      renamingNodeId: null,
      renameValue: "",
    }));
  }, []);

  const setRenameValue = useCallback((value: string) => {
    setState((prev) => ({ ...prev, renameValue: value }));
  }, []);

  // ── Clipboard ───────────────────────────────────────

  const cutSelected = useCallback(() => {
    const ids = Array.from(state.selectedNodeIds);

    if (ids.length > 0) {
      fsCut(ids);
    }
  }, [state.selectedNodeIds, fsCut]);

  const copySelected = useCallback(() => {
    const ids = Array.from(state.selectedNodeIds);

    if (ids.length > 0) {
      fsCopy(ids);
    }
  }, [state.selectedNodeIds, fsCopy]);

  const pasteHere = useCallback(async () => {
    const parentId = state.currentDirId;

    if (!parentId) {
      return;
    }

    await fsPaste(parentId);
  }, [state.currentDirId, fsPaste]);

  // ── Search ──────────────────────────────────────────

  const setSearchQuery = useCallback(
    (query: string) => {
      setState((prev) => ({
        ...prev,
        searchQuery: query,
        isSearching: query.trim().length > 0,
      }));

      if (query.trim()) {
        fsSearch(query.trim());
      } else {
        fsClearSearch();
      }
    },
    [fsSearch, fsClearSearch],
  );

  const clearSearch = useCallback(() => {
    setState((prev) => ({
      ...prev,
      searchQuery: "",
      isSearching: false,
    }));
    fsClearSearch();
  }, [fsClearSearch]);

  // ── View Controls ───────────────────────────────────

  const setViewMode = useCallback((mode: FilesViewMode) => {
    setState((prev) => ({ ...prev, viewMode: mode }));
  }, []);

  const setSortConfig = useCallback((config: FilesSortConfig) => {
    setState((prev) => ({ ...prev, sortConfig: config }));
  }, []);

  const toggleHidden = useCallback(() => {
    setState((prev) => ({ ...prev, showHidden: !prev.showHidden }));
  }, []);

  const closePreview = useCallback(() => {
    setState((prev) => ({ ...prev, previewNodeId: null }));
  }, []);

  // ── Context Menu ────────────────────────────────────

  const openContextMenu = useCallback(
    (x: number, y: number, nodeId: string | null) => {
      setState((prev) => ({
        ...prev,
        contextMenu: { x, y, nodeId },
      }));

      if (nodeId && !state.selectedNodeIds.has(nodeId)) {
        setState((prev) => ({
          ...prev,
          selectedNodeIds: new Set([nodeId]),
          contextMenu: { x, y, nodeId },
        }));
      }
    },
    [state.selectedNodeIds],
  );

  const closeContextMenu = useCallback(() => {
    setState((prev) => ({ ...prev, contextMenu: null }));
  }, []);

  const restoreSelected = useCallback(async () => {
    for (const id of state.selectedNodeIds) {
      await fsRestoreNode(id);
    }
  }, [state.selectedNodeIds, fsRestoreNode]);

  // ── Keyboard shortcuts ──────────────────────────────

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      const isCmd = event.metaKey || event.ctrlKey;

      if (isCmd && event.key === "a") {
        event.preventDefault();
        selectAll();

        return;
      }

      if (isCmd && event.key === "c") {
        event.preventDefault();
        copySelected();

        return;
      }

      if (isCmd && event.key === "x") {
        event.preventDefault();
        cutSelected();

        return;
      }

      if (isCmd && event.key === "v") {
        event.preventDefault();
        pasteHere();

        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        if (state.selectedNodeIds.size > 0 && !state.renamingNodeId) {
          event.preventDefault();
          deleteSelected();
        }

        return;
      }

      if (event.key === "Enter" && state.selectedNodeIds.size === 1) {
        event.preventDefault();
        const [nodeId] = state.selectedNodeIds;

        openNode(nodeId);

        return;
      }

      if (event.key === "Escape") {
        if (state.contextMenu) {
          closeContextMenu();
        } else if (state.previewNodeId) {
          closePreview();
        } else {
          clearSelection();
        }
      }
    },
    [
      selectAll,
      copySelected,
      cutSelected,
      pasteHere,
      deleteSelected,
      openNode,
      clearSelection,
      closeContextMenu,
      closePreview,
      state.selectedNodeIds,
      state.renamingNodeId,
      state.contextMenu,
      state.previewNodeId,
    ],
  );

  return {
    // State
    ...state,
    fsHydrated,
    fsClipboard,
    fsSearchResults,

    // Computed
    visibleChildren,
    breadcrumbTrail,
    sidebarRoots,
    previewNode,
    fsNodeMap,
    fsReadContent,

    // Navigation
    navigateTo,
    navigateUp,
    goBack,
    goForward,
    canGoBack: state.backStack.length > 0,
    canGoForward: state.forwardStack.length > 0,
    openNode,

    // Trash
    inTrash,
    restoreSelected,
    emptyTrash: fsEmptyTrash,

    // Selection
    selectNode,
    selectAll,
    clearSelection,
    handleItemPointerDown,

    // CRUD
    createNewFile,
    createNewFolder,
    deleteSelected,
    startRename,
    commitRename,
    cancelRename,
    setRenameValue,

    // Clipboard
    cutSelected,
    copySelected,
    pasteHere,

    // Search
    setSearchQuery,
    clearSearch,

    // View
    setViewMode,
    setSortConfig,
    toggleHidden,
    closePreview,

    // Context menu
    openContextMenu,
    closeContextMenu,

    // Keyboard
    handleKeyDown,
  };
}
