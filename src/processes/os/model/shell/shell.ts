import type { AppCommand, CommandContext } from "../../../../entities/command";
import type { FileService } from "../files/file-service";
import { toFsError } from "../files/errors";
import { parseLine, ShellSyntaxError, type SimpleCommand, type Word } from "./parse";
import { absolutePath, baseName, HOME, parentPath } from "./paths";

/** One terminal's own directory, variables and last exit code. */
export type ShellSession = {
  cwdId: string;
  env: Record<string, string>;
  status: number;
};

export type ShellIo = {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  /** A line typed at the terminal, or null on Ctrl+D. */
  readLine: () => Promise<string | null>;
};

/** Built-ins also get the session, so that `cd` and `export` can change it. */
export type BuiltinContext = CommandContext & { session: ShellSession; commands: () => AppCommand[] };
export type Builtin = Omit<AppCommand, "run"> & { run: (context: BuiltinContext) => Promise<number> };

type ShellOptions = {
  files: FileService;
  builtins: Builtin[];
  /** Commands that installed apps added. */
  appCommands?: () => AppCommand[];
};

const CANCELLED = 130;

export function createShell({ files, builtins, appCommands = () => [] }: ShellOptions) {
  // A built-in wins over an app command of the same name.
  const commands = (): AppCommand[] => {
    const names = new Set(builtins.map((builtin) => builtin.name));

    return [...(builtins as AppCommand[]), ...appCommands().filter((command) => !names.has(command.name))];
  };

  const expand = (word: Word, session: ShellSession): string | null => {
    let text = "";
    let quoted = false;

    word.forEach((part, index) => {
      if ("variable" in part) {
        text += part.variable === "?" ? String(session.status) : (session.env[part.variable] ?? "");
        return;
      }

      quoted ||= part.quoted;
      text +=
        index === 0 && !part.quoted && (part.text === "~" || part.text.startsWith("~/"))
          ? `${session.env.HOME ?? HOME}${part.text.slice(1)}`
          : part.text;
    });

    // An unset variable on its own is no argument at all.
    return text || quoted ? text : null;
  };

  const cwdPath = async (session: ShellSession) => {
    const path = await files.pathOf(session.cwdId);

    if (path !== null) {
      return path;
    }

    // The directory was deleted while the shell was in it.
    const home = await files.resolve(HOME);

    session.cwdId = home!.id;

    return HOME;
  };

  const writeFile = async (path: string, text: string, append: boolean) => {
    const parent = await files.resolve(parentPath(path));

    if (!parent || parent.type !== "directory") {
      throw new Error("No such directory");
    }

    await files.writeFileIn(parent.id, baseName(path), text, { append });
  };

  const runCommand = async (
    command: SimpleCommand,
    session: ShellSession,
    io: { input: string | null; stdout: (text: string) => void; stderr: (text: string) => void; readLine: ShellIo["readLine"] },
    signal: AbortSignal,
  ): Promise<number> => {
    const argv = command.words.map((word) => expand(word, session)).filter((arg): arg is string => arg !== null);
    const cwd = { id: session.cwdId, path: await cwdPath(session) };
    let { stdout, stderr, input } = io;
    const outputs: Array<{ path: string; append: boolean; chunks: string[] }> = [];

    for (const redirect of command.redirects) {
      if ("toStdout" in redirect) {
        stderr = stdout;
        continue;
      }

      const target = expand(redirect.target, session) ?? "";
      const path = absolutePath(cwd.path, target);

      if (redirect.fd === 0) {
        const node = await files.resolve(path);

        if (!node || node.type !== "file") {
          io.stderr(`portos: ${target}: No such file\n`);

          return 1;
        }

        input = (await files.readText(node.id)).content;
        continue;
      }

      const chunks: string[] = [];

      try {
        // Fails before the command runs, and empties the file as a shell does.
        await writeFile(path, "", redirect.append);
      } catch (error) {
        io.stderr(`portos: ${target}: ${(error as Error).message}\n`);

        return 1;
      }

      outputs.push({ path, append: redirect.append, chunks });

      const write = (text: string) => void chunks.push(text);

      if (redirect.fd === 1) {
        stdout = write;
      } else {
        stderr = write;
      }
    }

    // `NAME=value` on its own sets a variable of this session.
    const assignment = /^([A-Za-z_]\w*)=(.*)$/s;

    if (argv.length && argv.every((arg) => assignment.test(arg))) {
      for (const arg of argv) {
        const [, name, value] = assignment.exec(arg)!;

        session.env[name] = value;
      }

      return 0;
    }

    let status = 0;

    if (argv.length) {
      const [name, ...args] = argv;
      const found = commands().find((entry) => entry.name === name);

      if (!found) {
        stderr(`portos: ${name}: command not found\n`);
        status = 127;
      } else {
        let consumed = false;
        const context: BuiltinContext = {
          args,
          env: session.env,
          cwd,
          session,
          commands,
          files,
          signal,
          stdout,
          stderr,
          resolvePath: (path) => absolutePath(cwd.path, path),
          stdin: {
            isTerminal: input === null,
            async readLine() {
              if (input === null) {
                return io.readLine();
              }

              if (consumed || !input) {
                return null;
              }

              const end = input.indexOf("\n");
              const line = end < 0 ? input : input.slice(0, end);

              input = end < 0 ? "" : input.slice(end + 1);
              consumed = input === "";

              return line;
            },
            async readAll() {
              if (input !== null) {
                const all = input;

                input = "";

                return all;
              }

              let all = "";

              for (let line = await io.readLine(); line !== null; line = await io.readLine()) {
                all += `${line}\n`;
              }

              return all;
            },
          },
        };

        try {
          status = await found.run(context);
        } catch (error) {
          if (!signal.aborted) {
            stderr(`${name}: ${error instanceof Error ? error.message : toFsError(error).message}\n`);
          }

          status = 1;
        }
      }
    }

    for (const output of outputs) {
      try {
        await writeFile(output.path, output.chunks.join(""), output.append);
      } catch (error) {
        io.stderr(`portos: ${output.path}: ${(error as Error).message}\n`);
        status = 1;
      }
    }

    return signal.aborted ? CANCELLED : status;
  };

  return {
    commands,
    cwdPath,

    async run(line: string, session: ShellSession, io: ShellIo, signal: AbortSignal): Promise<number> {
      let statements;

      try {
        statements = parseLine(line);
      } catch (error) {
        if (!(error instanceof ShellSyntaxError)) {
          throw error;
        }

        io.stderr(`portos: ${error.message}\n`);

        return (session.status = 2);
      }

      let skip = false;

      for (const { pipeline, next } of statements) {
        if (!skip) {
          let input: string | null = null;

          // Each stage finishes before the next one reads what it wrote.
          for (let index = 0; index < pipeline.length && !signal.aborted; index += 1) {
            const last = index === pipeline.length - 1;
            const chunks: string[] = [];

            session.status = await runCommand(
              pipeline[index],
              // A pipeline stage can't change the shell it runs in.
              pipeline.length > 1 ? { ...session, env: { ...session.env } } : session,
              {
                input,
                stdout: last ? io.stdout : (text) => void chunks.push(text),
                stderr: io.stderr,
                readLine: io.readLine,
              },
              signal,
            );
            input = chunks.join("");
          }
        }

        if (signal.aborted) {
          return (session.status = CANCELLED);
        }

        // `a && b || c`: a skipped command leaves the status as it was.
        skip = next === "&&" ? session.status !== 0 : next === "||" ? session.status === 0 : false;
      }

      return session.status;
    },
  };
}

export type Shell = ReturnType<typeof createShell>;
