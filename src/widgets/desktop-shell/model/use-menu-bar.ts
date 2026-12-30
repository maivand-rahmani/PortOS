"use client";

import { useOSStore } from "@/processes";
import type { DesktopBounds } from "@/entities/window";

import { BOOT_SESSION_KEY } from "./desktop-shell.constants";
import type { MenuBarMenu } from "./menu-bar.types";

type UseMenuBarParams = {
  desktopBounds: DesktopBounds | null;
  onOpenMissionControl: () => void;
};

/** Builds the menu bar for whichever app is in front. Every item runs a real system action. */
export function useMenuBar({ desktopBounds, onOpenMissionControl }: UseMenuBarParams): MenuBarMenu[] {
  const appMap = useOSStore((state) => state.appMap);
  const windows = useOSStore((state) => state.windows);
  const activeWindowId = useOSStore((state) => state.activeWindowId);

  const activeWindow = windows.find((window) => window.id === activeWindowId && !window.isMinimized);
  const activeApp = activeWindow ? appMap[activeWindow.appId] : undefined;
  const appName = activeApp?.name ?? "PortOS";
  const appWindows = activeApp ? windows.filter((window) => window.appId === activeApp.id) : [];
  const store = useOSStore.getState;

  const openApp = (appId: string) => {
    if (desktopBounds) {
      void store().activateApp(appId, desktopBounds);
    }
  };

  return [
    {
      id: "system",
      label: "PortOS menu",
      items: [
        { id: "about", label: "About This PortOS", onSelect: () => openApp("system-info") },
        { kind: "separator", id: "s1" },
        { id: "settings", label: "System Settings…", onSelect: () => openApp("settings") },
        { kind: "separator", id: "s2" },
        {
          id: "restart",
          label: "Restart…",
          onSelect: () => {
            window.sessionStorage.removeItem(BOOT_SESSION_KEY);
            window.location.reload();
          },
        },
      ],
    },
    {
      id: "app",
      label: appName,
      items: [
        {
          id: "hide",
          label: `Hide ${appName}`,
          disabled: !activeApp,
          onSelect: () => appWindows.forEach((window) => store().minimizeWindow(window.id)),
        },
        {
          id: "quit",
          label: `Quit ${appName}`,
          disabled: !activeApp,
          onSelect: () => appWindows.forEach((window) => void store().requestCloseWindow(window.id)),
        },
      ],
    },
    {
      id: "file",
      label: "File",
      items: [
        {
          id: "new-window",
          label: "New Window",
          onSelect: () => {
            if (desktopBounds) {
              void store().launchApp(activeApp?.id ?? "files", desktopBounds);
            }
          },
        },
        {
          id: "close-window",
          label: "Close Window",
          disabled: !activeWindow,
          onSelect: () => activeWindow && void store().requestCloseWindow(activeWindow.id),
        },
      ],
    },
    {
      id: "view",
      label: "View",
      items: [
        {
          id: "fullscreen",
          label: activeWindow?.isFullscreen ? "Exit Full Screen" : "Enter Full Screen",
          disabled: !activeWindow || !desktopBounds,
          onSelect: () => {
            if (activeWindow && desktopBounds) {
              store().toggleWindowFullscreen(activeWindow.id, desktopBounds);
            }
          },
        },
        { id: "mission-control", label: "Mission Control", onSelect: onOpenMissionControl },
      ],
    },
    {
      id: "window",
      label: "Window",
      items: [
        {
          id: "minimize",
          label: "Minimize",
          disabled: !activeWindow,
          onSelect: () => activeWindow && store().minimizeWindow(activeWindow.id),
        },
        {
          id: "zoom",
          label: "Zoom",
          disabled: !activeWindow || activeWindow.isFullscreen,
          onSelect: () => {
            if (activeWindow && desktopBounds) {
              store().toggleWindowMaximize(activeWindow.id, desktopBounds);
            }
          },
        },
        ...(windows.length > 0 ? [{ kind: "separator" as const, id: "s1" }] : []),
        ...windows.map((window) => ({
          id: window.id,
          label: window.title,
          checked: window.id === activeWindowId,
          onSelect: () =>
            window.isMinimized ? store().restoreWindow(window.id) : store().focusWindow(window.id),
        })),
      ],
    },
    {
      id: "help",
      label: "Help",
      items: [{ id: "docs", label: "PortOS Documentation", onSelect: () => openApp("docs") }],
    },
  ];
}
