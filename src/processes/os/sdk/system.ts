/** The running system, for apps that show or change it. */
import { useOSStore } from "../model/store/store";

export {
  DEFAULT_SYSTEM_SHORTCUT_BINDINGS,
  detectShortcutBindingConflict,
  formatShortcutBinding,
  getSystemShortcutBindings,
} from "../model/shortcut-manager";
export type {
  ShortcutBinding,
  ShortcutModifier,
  ShortcutPresetId,
  ShortcutSequenceKey,
  SystemShortcutBinding,
} from "../model/shortcut-manager/shortcut-manager.types";
export * from "../model/settings/settings.types";

export function notify(input: {
  title: string;
  body?: string;
  level?: "info" | "success" | "warning" | "error";
  appId?: string;
}) {
  useOSStore.getState().pushNotification(input);
}

export function useRunningApps() {
  return {
    apps: useOSStore((store) => store.apps),
    processes: useOSStore((store) => store.processes),
    windows: useOSStore((store) => store.windows),
    activeWindowId: useOSStore((store) => store.activeWindowId),
    bootProgress: useOSStore((store) => store.bootProgress),
  };
}

export function useAppIcon(appId: string) {
  return useOSStore((store) => store.appMap[appId]?.icon);
}

export function showWindow(windowId: string) {
  const store = useOSStore.getState();

  if (store.windowRecord[windowId]?.isMinimized) {
    store.restoreWindow(windowId);
  }

  store.focusWindow(windowId);
}

export const terminateProcess = (processId: string) => useOSStore.getState().terminateProcess(processId);

export function useSystemSettings() {
  return {
    settings: useOSStore((store) => store.osSettings),
    wallpaperId: useOSStore((store) => store.wallpaperId),
    customWallpaperDataUrl: useOSStore((store) => store.customWallpaperDataUrl),
    updateSettings: useOSStore((store) => store.updateSettings),
    setWallpaper: useOSStore((store) => store.setWallpaper),
    setCustomWallpaper: useOSStore((store) => store.setCustomWallpaper),
  };
}
