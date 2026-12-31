import type { AppCommand as SdkCommand, CommandContext as SdkContext } from "@portos/sdk";

import type { FileService } from "@/processes/os/model/files";

/** What a command gets when the shell runs it. */
export type CommandContext = SdkContext<FileService>;
export type AppCommand = SdkCommand<FileService>;
