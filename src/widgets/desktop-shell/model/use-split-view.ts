"use client";

import { useState } from "react";

import { useOSStore } from "@/processes";
import type { DesktopBounds, WindowPosition } from "@/entities/window";

import type { SplitViewPickerState } from "./desktop-shell.types";

/** Picking the second app for a split view and dragging its divider. */
export function useSplitView(
  desktopBounds: DesktopBounds | null,
  getContainerPointer: (pointer: WindowPosition) => WindowPosition,
) {
  const [picker, setPicker] = useState<SplitViewPickerState | null>(null);
  const apps = useOSStore((state) => state.apps);
  const currentWorkspaceId = useOSStore((state) => state.currentWorkspaceId);

  const openPicker = (windowId: string, side: "left" | "right") => {
    const anchor = useOSStore.getState().windowRecord[windowId];

    if (!desktopBounds || !anchor) {
      return;
    }

    if (!anchor.isFullscreen) {
      useOSStore.getState().toggleWindowFullscreen(windowId, desktopBounds);
    }

    const current = useOSStore.getState().windowRecord[windowId] ?? anchor;
    setPicker({ workspaceId: current.workspaceId, anchorWindowId: windowId, side });
  };

  const chooseApp = async (appId: string) => {
    if (!desktopBounds || !picker) {
      return;
    }

    const store = useOSStore.getState();
    const existing = store.windows
      .filter((window) => window.appId === appId && window.id !== picker.anchorWindowId)
      .sort((left, right) => right.zIndex - left.zIndex)[0];
    const windowId = existing?.id ?? (await store.launchApp(appId, desktopBounds));

    if (windowId) {
      useOSStore.getState().enterSplitView(picker.anchorWindowId, windowId, picker.side, desktopBounds);
      setPicker(null);
    }
  };

  const beginResize = (pointerX: number) => {
    useOSStore
      .getState()
      .beginSplitViewResize(currentWorkspaceId, getContainerPointer({ x: pointerX, y: 0 }).x);
  };

  return {
    picker,
    candidates: apps.filter((app) => app.id !== "settings"),
    openPicker,
    closePicker: () => setPicker(null),
    chooseApp,
    beginResize,
  };
}
