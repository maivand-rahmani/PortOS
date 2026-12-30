import { useOSStore } from "../store/store";
import { files } from "../files";
import { coreCommands } from "./commands/core";
import { fileCommands } from "./commands/files";
import { systemCommands } from "./commands/system";
import { textCommands } from "./commands/text";
import { createShell } from "./shell";

export { completeLine, type Completion } from "./complete";
export { HOME } from "./paths";
export type { Shell, ShellSession, ShellIo } from "./shell";

/** The PortOS shell: the desktop's files and app registry behind a command line. */
export const shell = createShell({
  files,
  builtins: [...coreCommands, ...fileCommands, ...textCommands, ...systemCommands],
  appCommands: () => useOSStore.getState().apps.flatMap((app) => app.commands ?? []),
});
