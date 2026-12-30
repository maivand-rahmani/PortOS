import type { FileService } from "@/processes/os/model/files";

/** What a command gets when the shell runs it. */
export type CommandContext = {
  args: string[];
  env: Record<string, string>;
  /** The current directory: its id and its path. */
  cwd: { id: string; path: string };
  stdin: {
    /** False when the input comes from a pipe or a file. */
    isTerminal: boolean;
    /** The next line, or null at end of input. */
    readLine: () => Promise<string | null>;
    readAll: () => Promise<string>;
  };
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  /** Aborted by Ctrl+C. */
  signal: AbortSignal;
  files: FileService;
  /** Turns a command argument into an absolute path. */
  resolvePath: (input: string) => string;
};

export type AppCommand = {
  name: string;
  summary: string;
  usage?: string;
  /** Returns the exit code. */
  run: (context: CommandContext) => Promise<number>;
};
