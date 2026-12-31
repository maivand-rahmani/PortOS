import { defineApp } from "@/processes/os/sdk/define-app";

import SettingsIcon from "./icon";

export const settingsAppConfig = defineApp({
  id: "settings",
  name: "Settings",
  description: "System preferences: wallpaper, appearance, dock, accessibility, and storage.",
  icon: SettingsIcon,
  tint: "#6366f1",
  category: "Utilities",
  order: 100,
  window: {
    width: 760,
    height: 540,
    minWidth: 640,
    minHeight: 440,
    chrome: "unified",
  },
  load: async () => {
    const appModule = await import("./ui/settings-app");

    return { component: appModule.SettingsApp };
  },
});
