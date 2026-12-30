"use client";

import { useMemo, useState } from "react";

import { useOSStore } from "@/processes";
import type { DesktopBounds, WindowPosition } from "@/entities/window";

import { DOCK_MENU } from "./desktop-shell.constants";
import { getDockAppStates, getDockMenuEntries } from "./desktop-shell.layout";
import type { DockMenuAction, DockMenuModel } from "./desktop-shell.types";

/** Dock contents and its context menu. */
export function useDock(desktopBounds: DesktopBounds | null) {
  const [menu, setMenu] = useState<DockMenuModel | null>(null);
  const apps = useOSStore((state) => state.apps);
  const windows = useOSStore((state) => state.windows);
  const activeWindowId = useOSStore((state) => state.activeWindowId);
  const currentWorkspaceId = useOSStore((state) => state.currentWorkspaceId);

  const dockApps = useMemo(
    () => getDockAppStates(apps, windows, activeWindowId, currentWorkspaceId),
    [activeWindowId, apps, currentWorkspaceId, windows],
  );
  const minimizedWindows = useMemo(
    () => windows.filter((window) => window.isMinimized && window.workspaceId === currentWorkspaceId),
    [currentWorkspaceId, windows],
  );

  const openApp = (appId: string) => {
    setMenu(null);

    if (desktopBounds) {
      void useOSStore.getState().activateApp(appId, desktopBounds);
    }
  };

  const openMenu = (appId: string, anchor: WindowPosition) => {
    const item = dockApps.find((entry) => entry.app.id === appId);

    if (!item || !desktopBounds) {
      return;
    }

    setMenu({
      item,
      entries: getDockMenuEntries(item),
      position: {
        x: Math.min(
          Math.max(anchor.x - DOCK_MENU.width / 2, DOCK_MENU.safeMargin),
          desktopBounds.width - DOCK_MENU.width - DOCK_MENU.safeMargin,
        ),
        y: anchor.y + DOCK_MENU.verticalOffset,
      },
    });
  };

  const runMenuAction = (action: DockMenuAction) => {
    setMenu(null);

    const store = useOSStore.getState();
    const item = dockApps.find((entry) => entry.app.id === action.appId);

    switch (action.id) {
      case "open-app":
        openApp(action.appId);
        return;
      case "new-window":
        if (desktopBounds) {
          void store.launchApp(action.appId, desktopBounds);
        }
        return;
      case "restore-all-windows":
        item?.minimizedWindows.forEach((window) => store.restoreWindow(window.id));
        return;
      case "focus-window":
        store.focusWindow(action.windowId);
        return;
      case "restore-window":
        store.restoreWindow(action.windowId);
        return;
      case "minimize-window":
        store.minimizeWindow(action.windowId);
        return;
      case "quit-app":
        item?.windows.forEach((window) => {
          const runtimeWindow = store.windowRecord[window.id];

          if (runtimeWindow) {
            store.terminateProcess(runtimeWindow.processId);
          }
        });
    }
  };

  return {
    dockApps,
    minimizedWindows,
    menu,
    closeMenu: () => setMenu(null),
    openApp,
    openMenu,
    runMenuAction,
  };
}
