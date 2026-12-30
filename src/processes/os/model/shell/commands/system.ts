import { useOSStore } from "../../store/store";
import type { Builtin, BuiltinContext } from "../shell";

const store = () => useOSStore.getState();

/** The one window or process that `token` names: an id prefix, an app id or part of a title. */
function pick<T extends { id: string; appId: string }>(
  items: T[],
  token: string | undefined,
  title: (item: T) => string,
  { stderr }: BuiltinContext,
) {
  const needle = token?.toLowerCase();
  const matches = needle
    ? items.filter(
        (item) => item.id.startsWith(needle) || item.appId === needle || title(item).toLowerCase().includes(needle),
      )
    : [];

  if (matches.length === 1) {
    return matches[0];
  }

  stderr(
    !token
      ? "A target is required.\n"
      : matches.length
        ? `${token} is ambiguous:\n${matches.map((item) => `  ${item.id.slice(0, 6)} ${title(item)}\n`).join("")}`
        : `${token}: not found\n`,
  );

  return null;
}

function windowCommand(name: string, summary: string, action: (windowId: string) => void): Builtin {
  return {
    name,
    summary,
    usage: `${name} <window>`,
    async run(context) {
      const target = pick(store().windows, context.args[0], (window) => window.title, context);

      if (!target) {
        return 1;
      }

      action(target.id);

      return 0;
    },
  };
}

export const systemCommands: Builtin[] = [
  {
    name: "apps",
    summary: "List installed apps",
    async run({ stdout }) {
      for (const app of store().apps) {
        stdout(`${app.id.padEnd(14)}${app.name}\n`);
      }

      return 0;
    },
  },
  {
    name: "open",
    summary: "Open an app, file or folder",
    usage: "open <app|path>",
    async run({ args, files, resolvePath, stderr }) {
      if (!args[0]) {
        stderr("usage: open <app|path>\n");

        return 2;
      }

      if (store().appMap[args[0]]) {
        await store().activateApp(args[0]);

        return 0;
      }

      const node = await files.resolve(resolvePath(args[0]));

      if (!node) {
        stderr(`open: ${args[0]}: No such app or file\n`);

        return 1;
      }

      await store().openNode(node.id);

      return 0;
    },
  },
  {
    name: "ps",
    summary: "List running apps",
    async run({ stdout }) {
      stdout("PID      APP\n");

      for (const process of store().processes) {
        stdout(`${process.id.slice(0, 8)} ${process.appId}\n`);
      }

      return 0;
    },
  },
  {
    name: "windows",
    summary: "List open windows",
    async run({ stdout }) {
      const { windows, activeWindowId } = store();

      for (const window of windows) {
        const state = window.isMinimized ? "min" : window.id === activeWindowId ? "focus" : "open";

        stdout(`${window.id.slice(0, 6)}  ${window.appId.padEnd(12)} ${state.padEnd(6)} ${window.title}\n`);
      }

      return 0;
    },
  },
  windowCommand("focus", "Bring a window forward", (id) => {
    store().restoreWindow(id);
    store().focusWindow(id);
  }),
  windowCommand("minimize", "Minimize a window", (id) => store().minimizeWindow(id)),
  windowCommand("restore", "Restore a window", (id) => store().restoreWindow(id)),
  windowCommand("maximize", "Make a window fullscreen", (id) => {
    if (!store().windowRecord[id]?.isFullscreen) {
      store().toggleWindowFullscreen(id, { width: window.innerWidth, height: window.innerHeight });
    }
  }),
  windowCommand("close", "Close a window", (id) => void store().requestCloseWindow(id)),
  {
    name: "kill",
    summary: "Force quit a process",
    usage: "kill <pid|app>",
    async run(context) {
      const processes = store().processes;
      const target = pick(
        processes,
        context.args[0],
        (process) => process.name,
        context,
      );

      if (!target) {
        return 1;
      }

      store().terminateProcess(target.id);

      return 0;
    },
  },
  {
    name: "sysinfo",
    summary: "Show runtime numbers",
    async run({ stdout }) {
      const { apps, processes, windows } = store();

      stdout(`apps installed: ${apps.length}\nrunning processes: ${processes.length}\nopen windows: ${windows.length}\n`);

      return 0;
    },
  },
];
