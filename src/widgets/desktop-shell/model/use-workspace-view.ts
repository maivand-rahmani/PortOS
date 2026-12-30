"use client";

import { useMemo } from "react";

import {
  getWorkspaceById,
  getWorkspaceIndex,
  isFullscreenWorkspace as isFullscreenWorkspaceModel,
  useOSStore,
} from "@/processes";

import { sortWorkspaces } from "./desktop-shell.layout";
import type { SpacedWindowRenderItem, WindowRenderItem, WorkspaceRenderItem } from "./desktop-shell.types";

/** Derives what each desktop space should render from the runtime state. */
export function useWorkspaceView() {
  const appMap = useOSStore((state) => state.appMap);
  const windows = useOSStore((state) => state.windows);
  const activeWindowId = useOSStore((state) => state.activeWindowId);
  const currentWorkspaceId = useOSStore((state) => state.currentWorkspaceId);
  const workspaces = useOSStore((state) => state.workspaces);
  const dragWindowId = useOSStore((state) => state.dragState?.windowId ?? null);
  const resizeWindowId = useOSStore((state) => state.resizeState?.windowId ?? null);

  const orderedWorkspaces = useMemo(() => sortWorkspaces(workspaces), [workspaces]);

  // Every window, minimized ones too, in an order that focusing and moving never change.
  const allWindows = useMemo<SpacedWindowRenderItem[]>(
    () =>
      [...windows]
        .sort((left, right) => left.id.localeCompare(right.id))
        .flatMap((window) => {
          const spaceIndex = getWorkspaceIndex(orderedWorkspaces, window.workspaceId);
          const app = appMap[window.appId];

          if (!app || spaceIndex < 0) {
            return [];
          }

          return [
            {
              window,
              app,
              space: orderedWorkspaces[spaceIndex],
              spaceIndex,
              isActive: window.id === activeWindowId,
              isDragging: dragWindowId === window.id,
              isResizing: resizeWindowId === window.id,
            },
          ];
        }),
    [activeWindowId, appMap, dragWindowId, orderedWorkspaces, resizeWindowId, windows],
  );

  const workspaceRenderItems = useMemo<WorkspaceRenderItem[]>(
    () =>
      orderedWorkspaces.map((workspace) => ({
        workspace,
        isActive: workspace.id === currentWorkspaceId,
        windows: windows
          .filter((window) => window.workspaceId === workspace.id && !window.isMinimized)
          .sort((left, right) => left.zIndex - right.zIndex)
          .map<WindowRenderItem>((window) => ({
            window,
            app: appMap[window.appId],
            isActive: window.id === activeWindowId,
            isDragging: dragWindowId === window.id,
            isResizing: resizeWindowId === window.id,
          }))
          .filter((entry) => Boolean(entry.app)),
      })),
    [activeWindowId, appMap, currentWorkspaceId, dragWindowId, orderedWorkspaces, resizeWindowId, windows],
  );

  const currentWorkspace = getWorkspaceById(orderedWorkspaces, currentWorkspaceId);

  return {
    currentWorkspaceId,
    currentWorkspaceIndex: Math.max(0, getWorkspaceIndex(orderedWorkspaces, currentWorkspaceId)),
    isFullscreenWorkspace: isFullscreenWorkspaceModel(currentWorkspace),
    currentSplitView: currentWorkspace?.splitView ?? null,
    allWindows,
    workspaceRenderItems,
    visibleWindows: workspaceRenderItems.find((item) => item.isActive)?.windows ?? [],
  };
}
