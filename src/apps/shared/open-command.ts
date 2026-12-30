import type { AppCommand } from "@/entities/command";
import { useOSStore } from "@/processes/os/model/store/store";

/** A command that opens one file, creating it first when it doesn't exist. */
export function openFileCommand(name: string, summary: string): AppCommand {
  return {
    name,
    summary,
    usage: `${name} <file>`,
    async run({ args, files, resolvePath, stderr }) {
      if (!args[0]) {
        stderr(`usage: ${name} <file>\n`);

        return 2;
      }

      const path = resolvePath(args[0]);
      let node = await files.resolve(path);

      if (!node) {
        const slash = path.lastIndexOf("/");
        const parent = await files.resolve(path.slice(0, slash) || "/");

        if (!parent) {
          stderr(`${name}: ${args[0]}: No such directory\n`);

          return 1;
        }

        node = await files.createFile(parent.id, path.slice(slash + 1));
      }

      await useOSStore.getState().openNode(node.id);

      return 0;
    },
  };
}
