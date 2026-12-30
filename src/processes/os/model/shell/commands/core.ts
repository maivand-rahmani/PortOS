import type { Builtin } from "../shell";
import { HOME } from "../paths";

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);

    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve();
    });
  });

export const coreCommands: Builtin[] = [
  {
    name: "help",
    summary: "List commands",
    async run({ commands, stdout }) {
      for (const command of commands()) {
        stdout(`${(command.usage ?? command.name).padEnd(30)}${command.summary}\n`);
      }

      stdout("\nPipes |, redirects > >> < 2> 2>&1, ; && ||, $VARIABLES and quotes work as in sh.\n");

      return 0;
    },
  },
  {
    name: "echo",
    summary: "Print the arguments",
    async run({ args, stdout }) {
      const newline = args[0] !== "-n";

      stdout(`${(newline ? args : args.slice(1)).join(" ")}${newline ? "\n" : ""}`);

      return 0;
    },
  },
  {
    name: "pwd",
    summary: "Print the current directory",
    async run({ cwd, stdout }) {
      stdout(`${cwd.path}\n`);

      return 0;
    },
  },
  {
    name: "cd",
    summary: "Change directory",
    usage: "cd [dir]",
    async run({ args, env, session, files, resolvePath, stderr }) {
      const target = args[0] ?? env.HOME ?? HOME;
      const path = resolvePath(target);

      if (path === "/") {
        stderr("cd: /: Start from a folder such as /Documents\n");

        return 1;
      }

      const node = await files.resolve(path);

      if (node?.type !== "directory") {
        stderr(`cd: ${target}: No such directory\n`);

        return 1;
      }

      session.cwdId = node.id;

      return 0;
    },
  },
  {
    name: "export",
    summary: "Set variables",
    usage: "export NAME=value",
    async run({ args, session, stderr }) {
      for (const arg of args) {
        const match = /^([A-Za-z_]\w*)(?:=(.*))?$/s.exec(arg);

        if (!match) {
          stderr(`export: ${arg}: not a valid name\n`);

          return 1;
        }

        session.env[match[1]] = match[2] ?? session.env[match[1]] ?? "";
      }

      return 0;
    },
  },
  {
    name: "unset",
    summary: "Remove variables",
    usage: "unset NAME",
    async run({ args, session }) {
      for (const name of args) {
        delete session.env[name];
      }

      return 0;
    },
  },
  {
    name: "env",
    summary: "List variables",
    async run({ env, stdout }) {
      for (const [name, value] of Object.entries(env)) {
        stdout(`${name}=${value}\n`);
      }

      return 0;
    },
  },
  {
    name: "sleep",
    summary: "Wait some seconds",
    usage: "sleep <seconds>",
    async run({ args, signal, stderr }) {
      const seconds = Number(args[0]);

      if (!Number.isFinite(seconds) || seconds < 0) {
        stderr("usage: sleep <seconds>\n");

        return 2;
      }

      await sleep(seconds * 1000, signal);

      return 0;
    },
  },
  {
    name: "date",
    summary: "Print the date and time",
    async run({ stdout }) {
      stdout(`${new Date().toString()}\n`);

      return 0;
    },
  },
  {
    name: "whoami",
    summary: "Print the user name",
    async run({ env, stdout }) {
      stdout(`${env.USER ?? "guest"}\n`);

      return 0;
    },
  },
  { name: "true", summary: "Succeed", run: async () => 0 },
  { name: "false", summary: "Fail", run: async () => 1 },
];
