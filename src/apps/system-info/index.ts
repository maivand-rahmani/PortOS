import type { AppConfig } from "@/entities/app";

import SystemInfoIcon from "./icon";

export const systemInfoAppConfig: AppConfig = {
  id: "system-info",
  name: "System Info",
  description: "Running processes and open windows.",
  icon: SystemInfoIcon,
  tint: "#111111",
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
};
