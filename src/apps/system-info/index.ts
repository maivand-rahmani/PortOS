import { defineApp } from "@/processes/os/sdk/define-app";

import SystemInfoIcon from "./icon";

export const systemInfoAppConfig = defineApp({
  id: "system-info",
  name: "System Info",
  description: "Running processes and open windows.",
  icon: SystemInfoIcon,
  tint: "#111111",
  category: "Utilities",
  order: 90,
  window: {
    width: 820,
    height: 540,
    minWidth: 620,
    minHeight: 400,
    chrome: "unified",
  },
  load: async () => {
    const appModule = await import("./ui/system-info-app");

    return { component: appModule.SystemInfoApp };
  },
});
