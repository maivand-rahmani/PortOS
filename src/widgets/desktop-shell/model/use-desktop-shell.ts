"use client";

import { useCallback } from "react";

import { useOSStore } from "@/processes";
import type { WindowPosition } from "@/entities/window";
import type { WindowResizeDirection } from "@/processes";

import { useDesktopContextMenu } from "./desktop-context-menu/use-desktop-context-menu";
import { useBootSequence } from "./use-boot-sequence";
import { useDesktopBounds } from "./use-desktop-bounds";
import { useDesktopItems } from "./use-desktop-items";
import { useDesktopMarquee } from "./use-desktop-marquee";
import { useDesktopPointerEvents } from "./use-desktop-pointer-events";
import { useDock } from "./use-dock";
import { useLaunchLink } from "./use-launch-link";
import { useSessionPersistence } from "./use-session-persistence";
import { useSplitView } from "./use-split-view";
import { useSystemEvents } from "./use-system-events";
import { useWorkspaceView } from "./use-workspace-view";

/** Composes the focused shell hooks. Add new behavior to one of them, not here. */
export function useDesktopShell() {
  const { containerRef, desktopBounds, getContainerPointer } = useDesktopBounds();

  const contextMenu = useDesktopContextMenu();
  const desktop = useDesktopItems({
    desktopBounds,
    viewMode: contextMenu.desktopViewMode,
    getContainerPointer,
  });
  const workspace = useWorkspaceView();
  const dock = useDock(desktopBounds);
  const splitView = useSplitView(desktopBounds, getContainerPointer);
  const { marqueeState, beginMarquee, updateMarquee, endMarquee } = useDesktopMarquee();

  const handleMarqueeEnd = useCallback((ids: string[], isAdditive: boolean) => {
    const store = useOSStore.getState();
    store.setDesktopSelections(isAdditive ? [...new Set([...store.desktopSelections, ...ids])] : ids);
  }, []);

  const bootPhase = useOSStore((state) => state.bootPhase);

  useBootSequence(
    bootPhase,
    useOSStore((state) => state.setBootPhase),
    useOSStore((state) => state.setBootProgress),
    useOSStore((state) => state.addBootMessage),
    useOSStore((state) => state.completeBoot),
    useOSStore((state) => state.hydrateFileSystem),
    useOSStore((state) => state.hydrateSettings),
  );
  useSessionPersistence(desktopBounds);
  useSystemEvents();
  useLaunchLink();

  useDesktopPointerEvents({
    desktopBounds,
    desktopIconDragState: desktop.dragState,
    splitResizeState: useOSStore((state) => state.splitResizeState),
    updateFileDrag: useOSStore((state) => state.updateFileDrag),
    updateSplitResize: useOSStore((state) => state.updateSplitViewResize),
    updateWindowDrag: useOSStore((state) => state.updateWindowDrag),
    updateWindowResize: useOSStore((state) => state.updateWindowResize),
    endWindowDrag: useOSStore((state) => state.endWindowDrag),
    endFileDrag: useOSStore((state) => state.endFileDrag),
    endSplitResize: useOSStore((state) => state.endSplitViewResize),
    endWindowResize: useOSStore((state) => state.endWindowResize),
    snapWindowToZone: useOSStore((state) => state.snapWindowToZone),
    getContainerPointer,
    setDesktopIconDragState: desktop.setDragState,
    updateMarquee,
    endMarquee,
    desktopItems: desktop.items,
    handleMarqueeEnd,
    setIconDropTargetFolderId: desktop.setDropTargetFolderId,
  });

  return {
    containerRef,
    desktopBounds,
    getContainerPointer,
    bootPhase,
    contextMenu,
    desktop,
    workspace,
    dock,
    splitView,
    marqueeState,
    beginMarquee,
    beginWindowDrag: (windowId: string, pointer: WindowPosition) => {
      dock.closeMenu();
      useOSStore.getState().beginWindowDrag(windowId, getContainerPointer(pointer));
    },
    beginWindowResize: (windowId: string, direction: WindowResizeDirection, pointer: WindowPosition) => {
      dock.closeMenu();
      useOSStore.getState().beginWindowResize(windowId, direction, getContainerPointer(pointer));
    },
    toggleWindowMaximize: (windowId: string) => {
      if (desktopBounds) {
        useOSStore.getState().toggleWindowMaximize(windowId, desktopBounds);
      }
    },
    toggleWindowFullscreen: (windowId: string) => {
      if (desktopBounds) {
        useOSStore.getState().toggleWindowFullscreen(windowId, desktopBounds);
      }
    },
  };
}
