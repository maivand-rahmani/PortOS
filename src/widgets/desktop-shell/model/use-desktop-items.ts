"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { getNodePath, useOSStore } from "@/processes";
import type { DesktopBounds, WindowPosition } from "@/entities/window";
import { openEditorWithFile } from "@/shared/lib/os-actions/os-actions";
import { dispatchFilesFocusNodeRequest } from "@/shared/lib/os-events/files-os-events";
import { subscribeToFileSystemChanges, isFileSystemChangeWithinPath } from "@/shared/lib/fs/fs-events";
import { SYSTEM_SHARED_DIRECTORIES } from "@/shared/lib/fs/fs-paths";

import { getDesktopItems } from "./desktop-context-menu/desktop-items";
import type { ViewMode } from "./desktop-context-menu/desktop-context-menu.types";
import { getDesktopIconConfig } from "./desktop-shell.constants";
import { snapToRightAlignedGrid } from "./desktop-shell.layout";
import type { DesktopIconDragState } from "./desktop-shell.types";
import { useDesktopKeyboardNav } from "./use-desktop-keyboard-nav";
import { useDesktopSelection } from "./use-desktop-selection";

type UseDesktopItemsParams = {
  desktopBounds: DesktopBounds | null;
  viewMode: ViewMode;
  getContainerPointer: (pointer: WindowPosition) => WindowPosition;
};

/** The files and folders shown on the desktop: layout, selection, opening and dragging. */
export function useDesktopItems({ desktopBounds, viewMode, getContainerPointer }: UseDesktopItemsParams) {
  const [dragState, setDragState] = useState<DesktopIconDragState>(null);
  const [dropTargetFolderId, setDropTargetFolderId] = useState<string | null>(null);
  const [fsVersion, setFsVersion] = useState(0);

  const bootPhase = useOSStore((state) => state.bootPhase);
  const fsNodeMap = useOSStore((state) => state.fsNodeMap);
  const fsChildMap = useOSStore((state) => state.fsChildMap);
  const positions = useOSStore((state) => state.desktopIconPositions);
  const sortConfig = useOSStore((state) => state.desktopSort);
  const hydrated = useOSStore((state) => state.desktopHydrated);
  const hydrateDesktopState = useOSStore((state) => state.hydrateDesktopState);
  const persistDesktopPositions = useOSStore((state) => state.persistDesktopPositions);
  const { desktopSelections, handleItemClick, handleClearSelection } = useDesktopSelection();

  const items = useMemo(
    () => {
      // A change under the desktop folder bumps the version and rebuilds the list.
      void fsVersion;

      return getDesktopItems({
        fsNodeMap,
        fsChildMap,
        desktopIconPositions: positions,
        desktopBounds,
        sortConfig,
        viewMode,
      });
    },
    [fsNodeMap, fsChildMap, positions, desktopBounds, sortConfig, viewMode, fsVersion],
  );

  const allItemIds = useMemo(() => items.map((item) => `fs:${item.node.id}`), [items]);

  useEffect(() => {
    return subscribeToFileSystemChanges((detail) => {
      if (isFileSystemChangeWithinPath(detail, SYSTEM_SHARED_DIRECTORIES.desktop)) {
        setFsVersion((version) => version + 1);
      }
    });
  }, []);

  useEffect(() => {
    if (desktopBounds && bootPhase === "ready") {
      void hydrateDesktopState();
    }
  }, [desktopBounds, bootPhase, hydrateDesktopState]);

  useEffect(() => {
    if (!desktopBounds || !hydrated || bootPhase !== "ready") {
      return;
    }

    const store = useOSStore.getState();
    const { frame, spacing } = getDesktopIconConfig(viewMode);
    const snapped = Object.fromEntries(
      Object.entries(store.desktopIconPositions).map(([key, position]) => [
        key,
        snapToRightAlignedGrid(position, desktopBounds, frame, spacing),
      ]),
    );

    store.setDesktopIconPositions(snapped);
    void persistDesktopPositions();
  }, [viewMode, desktopBounds, hydrated, bootPhase, persistDesktopPositions]);

  const onItemClick = useCallback(
    (itemId: string, event: React.MouseEvent) => handleItemClick(itemId, event, allItemIds),
    [allItemIds, handleItemClick],
  );

  const openItem = useCallback(
    (itemId: string) => {
      const store = useOSStore.getState();
      const nodeId = itemId.slice(3);

      const node = store.fsNodeMap[nodeId];

      if (!desktopBounds || !node) {
        return;
      }

      // As on a Mac, a document opens in the editor and a folder opens in the file manager.
      if (node.type === "file") {
        void openEditorWithFile({ nodeId, path: getNodePath(nodeId, store.fsNodeMap), source: "desktop-icon" });
        return;
      }

      dispatchFilesFocusNodeRequest({ nodeId, source: "desktop-icon" });
      void store.activateApp("files", desktopBounds);
    },
    [desktopBounds],
  );

  const beginIconDrag = useCallback(
    (itemId: string, pointer: WindowPosition) => {
      const dragged = items.find((item) => `fs:${item.node.id}` === itemId);

      if (bootPhase !== "ready" || !dragged) {
        return;
      }

      const local = getContainerPointer(pointer);
      const store = useOSStore.getState();
      const isGroupDrag =
        store.desktopSelections.length > 1 && store.desktopSelections.includes(itemId);
      const draggedIds = isGroupDrag ? store.desktopSelections : [itemId];
      const initialPositions: Record<string, WindowPosition> = {};

      for (const item of items) {
        if (draggedIds.includes(`fs:${item.node.id}`)) {
          initialPositions[item.node.id] = { ...item.position };
        }
      }

      if (!isGroupDrag) {
        store.setDesktopSelection(itemId);
      }

      setDragState({
        appId: dragged.node.id,
        offset: { x: local.x - dragged.position.x, y: local.y - dragged.position.y },
        initialPositions,
      });
    },
    [bootPhase, getContainerPointer, items],
  );

  useDesktopKeyboardNav(items, desktopSelections, openItem, desktopBounds, viewMode);

  return {
    items,
    allItemIds,
    selections: desktopSelections,
    clearSelection: handleClearSelection,
    onItemClick,
    openItem,
    beginIconDrag,
    dragState,
    setDragState,
    dropTargetFolderId,
    setDropTargetFolderId,
  };
}
