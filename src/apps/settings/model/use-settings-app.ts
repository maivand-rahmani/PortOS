"use client";

import { useCallback } from "react";

import {
  DEFAULT_OS_SETTINGS,
  DEFAULT_SYSTEM_SHORTCUT_BINDINGS,
  detectShortcutBindingConflict,
  files,
  formatShortcutBinding,
  getSystemShortcutBindings,
  useFileTree,
  useRunningApps,
  useSystemSettings,
  type OSSettings,
  type ShortcutBinding,
  type ShortcutPresetId,
  type SystemShortcutBinding,
} from "@/processes/os/sdk";
import type { Wallpaper } from "@/shared/lib/app-data/wallpapers";

export type UseSettingsAppResult = {
  osSettings: OSSettings;
  shortcutBindings: SystemShortcutBinding[];
  wallpaperId: string;
  customWallpaperDataUrl: string | null;
  processCount: number;
  windowCount: number;
  fsNodeCount: number;
  updateSettings: (patch: Partial<OSSettings>) => Promise<void>;
  setWallpaperId: (id: Wallpaper["id"]) => void;
  setCustomWallpaper: (dataUrl: string) => Promise<void>;
  updateShortcutBinding: (id: ShortcutPresetId, binding: ShortcutBinding) => Promise<{ conflictId: ShortcutPresetId | null }>;
  resetShortcutBindings: () => Promise<void>;
  formatShortcutBindingLabel: (binding: ShortcutBinding) => string;
  exportVfs: () => Promise<void>;
  clearVfs: () => Promise<void>;
  resetSettings: () => Promise<void>;
};

export function useSettingsApp(): UseSettingsAppResult {
  const {
    settings: osSettings,
    wallpaperId,
    customWallpaperDataUrl,
    updateSettings: updateSettingsAction,
    setWallpaper: setWallpaperAction,
    setCustomWallpaper: setCustomWallpaperAction,
  } = useSystemSettings();
  const { processes, windows } = useRunningApps();
  const { nodes: fsNodes } = useFileTree();

  const updateSettings = useCallback(
    (patch: Partial<OSSettings>) => updateSettingsAction(patch),
    [updateSettingsAction],
  );

  const setWallpaperId = useCallback(
    (id: Wallpaper["id"]) => setWallpaperAction(id),
    [setWallpaperAction],
  );

  const setCustomWallpaper = useCallback(
    (dataUrl: string) => setCustomWallpaperAction(dataUrl),
    [setCustomWallpaperAction],
  );

  const updateShortcutBinding = useCallback(
    async (id: ShortcutPresetId, binding: ShortcutBinding) => {
      const nextBindings = {
        ...osSettings.shortcutBindings,
        [id]: binding,
      };
      const conflictId = detectShortcutBindingConflict(nextBindings, id, binding);

      if (conflictId) {
        return { conflictId };
      }

      await updateSettingsAction({ shortcutBindings: nextBindings });
      return { conflictId: null };
    },
    [osSettings.shortcutBindings, updateSettingsAction],
  );

  const resetShortcutBindings = useCallback(async () => {
    await updateSettingsAction({ shortcutBindings: DEFAULT_SYSTEM_SHORTCUT_BINDINGS });
  }, [updateSettingsAction]);

  const formatShortcutBindingLabel = useCallback(
    (binding: ShortcutBinding) => formatShortcutBinding(binding),
    [],
  );

  const exportVfs = useCallback(async () => {
    if (typeof window === "undefined") {
      return;
    }

    const data = await files.exportAll();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `portos-vfs-${new Date().toISOString().split("T")[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, []);

  const clearVfs = useCallback(async () => {
    if (typeof window === "undefined") {
      return;
    }

    await files.clearAll();
    window.location.reload();
  }, []);

  const resetSettings = useCallback(async () => {
    await updateSettingsAction({
      colorScheme: "dark",
      accentColor: "blue",
      dockIconSize: "medium",
      dockAutohide: false,
      reduceMotion: false,
      reduceTransparency: false,
      glassTint: 50,
      shortcutBindings: DEFAULT_SYSTEM_SHORTCUT_BINDINGS,
    });
  }, [updateSettingsAction]);

  return {
    osSettings,
    shortcutBindings: getSystemShortcutBindings(osSettings.shortcutBindings),
    wallpaperId,
    customWallpaperDataUrl,
    processCount: processes.length,
    windowCount: windows.length,
    fsNodeCount: fsNodes.length,
    updateSettings,
    setWallpaperId,
    setCustomWallpaper,
    updateShortcutBinding,
    resetShortcutBindings,
    formatShortcutBindingLabel,
    exportVfs,
    clearVfs,
    resetSettings,
  };
}
