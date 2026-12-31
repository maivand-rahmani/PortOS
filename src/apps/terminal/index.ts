import { defineApp } from "@/processes/os/sdk/define-app";

import { bashCommand } from "./commands";
import TerminalIcon from "./icon";

export const terminalAppConfig = defineApp({
  id: "terminal",
  name: "Terminal",
  description: "bash on the system's Linux, and the PortOS shell for apps and windows.",
  icon: TerminalIcon,
  tint: "#16a34a",
  category: "Developer Tools",
  order: 40,
  window: {
    width: 660,
    height: 430,
    minWidth: 420,
    minHeight: 260,
    chrome: "unified",
  },
  commands: [bashCommand],
  load: async () => {
    const appModule = await import("./ui/terminal-app");

    return { component: appModule.TerminalApp };
  },
});
