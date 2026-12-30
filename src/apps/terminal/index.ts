import { defineApp } from "@/processes/os/sdk/define-app";

import TerminalIcon from "./icon";

export const terminalAppConfig = defineApp({
  id: "terminal",
  name: "Terminal",
  description: "Shell commands for files, windows, and processes.",
  icon: TerminalIcon,
  tint: "#16a34a",
  window: {
    width: 660,
    height: 430,
    minWidth: 420,
    minHeight: 260,
  },
  load: async () => {
    const appModule = await import("./ui/terminal-app");

    return { component: appModule.TerminalApp };
  },
});
