import type { StateCreator } from "zustand";
import type { OSStore } from "../store.types";
import { PERSISTED_FILE_PATHS } from "@/shared/lib/fs/fs-paths";
import {
  DEFAULT_OS_SETTINGS,
} from "@/processes/os/model/settings/settings.types";
import {
  loadSettings,
  loadCustomWallpaper,
} from "@/processes/os/model/settings/settings.storage";
import { applySettingsToDOM } from "./helpers";
import { writeJsonAtPath } from "../../files/path-files";

export type SettingsSlice = Pick<
  OSStore,
  | "osSettings"
  | "hydrateSettings"
  | "updateSettings"
>;

export const createSettingsSlice: StateCreator<OSStore, [], [], SettingsSlice> = (set, get) => ({
  osSettings: DEFAULT_OS_SETTINGS,

  hydrateSettings: async () => {
    if (typeof window === "undefined") {
      return;
    }

    const [settings, customWallpaper] = await Promise.all([
      loadSettings(),
      loadCustomWallpaper(),
    ]);

    applySettingsToDOM(settings);

    set({
      osSettings: settings,
      customWallpaperDataUrl: customWallpaper,
    });
  },

  updateSettings: async (patch) => {
    const current = get().osSettings;
    const next = { ...current, ...patch };

    applySettingsToDOM(next);
    set({ osSettings: next });

    try {
      await writeJsonAtPath(PERSISTED_FILE_PATHS.settingsPreferences, next);
    } catch (error) {
      console.error("Settings persistence failed:", error);
      get().pushNotification({
        title: "System",
        body: "Failed to save settings.",
        level: "warning",
        appId: "system",
      });
    }
  },
});
