import { defineApp } from "@portos/sdk";

import BeamIcon from "./icon";

export const beamAppConfig = defineApp({
  id: "beam",
  name: "Beam",
  description: "Send files and text straight to another device.",
  icon: BeamIcon,
  tint: "#0ea5a4",
  category: "Utilities",
  order: 65,
  window: { width: 620, height: 640, minWidth: 420, minHeight: 520, chrome: "unified" },
  load: async () => {
    const appModule = await import("./ui/beam-app");

    return { component: appModule.BeamApp };
  },
});
