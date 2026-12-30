import type { AppCommand } from "@/entities/command";
import { openApp } from "@/processes/os/sdk/windows";

export const bashCommand: AppCommand = {
  name: "bash",
  summary: "Open a Linux shell",
  usage: "bash",
  async run({ args, stderr }) {
    if (args.length) {
      stderr("bash: opens the Linux app and takes no arguments\n");

      return 2;
    }

    await openApp("linux");

    return 0;
  },
};
