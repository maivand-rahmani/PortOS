import { defineApp } from "@/processes/os/sdk/define-app";

import { bashCommand } from "./commands";
import LinuxIcon from "./icon";

export const linuxAppConfig = defineApp({
  id: "linux",
  name: "Linux",
  description: "A real Linux shell with bash, running in this browser.",
  icon: LinuxIcon,
  tint: "#d4560f",
  window: {
    width: 720,
    height: 460,
    minWidth: 460,
    minHeight: 300,
    chrome: "unified",
  },
  commands: [bashCommand],
  load: async () => {
    const appModule = await import("./ui/linux-app");

    return { component: appModule.LinuxApp };
  },
});
