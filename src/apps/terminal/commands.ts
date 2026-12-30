import type { AppCommand } from "@/entities/command";
import { openAppWith } from "@/processes/os/sdk/windows";

export const bashCommand: AppCommand = {
  name: "bash",
  summary: "Switch Terminal to Linux",
  usage: "bash",
  async run({ args, stderr }) {
    if (args.length) {
      stderr("bash: switches Terminal to Linux and takes no arguments\n");

      return 2;
    }

    await openAppWith("terminal", { mode: "linux" });

    return 0;
  },
};
