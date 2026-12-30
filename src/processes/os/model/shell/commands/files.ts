import type { FileSystemNode } from "../../../../../entities/file-system";
import type { Builtin, BuiltinContext } from "../shell";
import { baseName, parentPath } from "../paths";

const flagsOf = (args: string[]) => ({
  flags: args.filter((arg) => /^-[a-zA-Z]+$/.test(arg)).join(""),
  rest: args.filter((arg) => !/^-[a-zA-Z]+$/.test(arg)),
});

const byName = (a: FileSystemNode, b: FileSystemNode) => a.name.localeCompare(b.name);
const label = (node: FileSystemNode) => (node.type === "directory" ? `${node.name}/` : node.name);

/** Runs `action` for each path argument. Missing paths are reported and set the exit code. */
async function forEachNode(
  name: string,
  { files, resolvePath, stderr }: BuiltinContext,
  paths: string[],
  action: (node: FileSystemNode, path: string) => Promise<void>,
) {
  let status = 0;

  for (const input of paths) {
    const node = await files.resolve(resolvePath(input));

    try {
      if (!node) {
        throw new Error("No such file or directory");
      }

      await action(node, input);
    } catch (error) {
      stderr(`${name}: ${input}: ${(error as Error).message}\n`);
      status = 1;
    }
  }

  return status;
}

/** Where `source` would land: inside an existing folder, or at the path itself. */
async function destination(context: BuiltinContext, target: string, sourceName: string) {
  const path = context.resolvePath(target);
  const node = await context.files.resolve(path);

  if (node?.type === "directory") {
    return { parent: node, name: sourceName, existing: await context.files.resolve(`${path}/${sourceName}`) };
  }

  const parent = await context.files.resolve(parentPath(path));

  if (parent?.type !== "directory") {
    throw new Error(`${target}: No such directory`);
  }

  return { parent, name: baseName(path), existing: node };
}

async function transfer(context: BuiltinContext, command: "mv" | "cp") {
  const { flags, rest } = flagsOf(context.args);
  const target = rest.pop();

  if (!target || !rest.length) {
    context.stderr(`usage: ${command} <source>... <destination>\n`);

    return 2;
  }

  if (rest.length > 1 && (await context.files.resolve(context.resolvePath(target)))?.type !== "directory") {
    context.stderr(`${command}: ${target}: Not a directory\n`);

    return 1;
  }

  return forEachNode(command, context, rest, async (node) => {
    if (command === "cp" && node.type === "directory" && !/[rR]/.test(flags)) {
      throw new Error("Is a directory (use -r)");
    }

    const to = await destination(context, target, node.name);

    // Like sh, writing onto a file replaces its content.
    if (to.existing && to.existing.id !== node.id) {
      if (to.existing.type !== "file" || node.type !== "file") {
        throw new Error(`${target}: Already exists`);
      }

      await context.files.write(to.existing.id, (await context.files.readText(node.id)).content);

      if (command === "mv") {
        await context.files.trash(node.id);
      }

      return;
    }

    if (command === "mv") {
      await context.files.move(node.id, to.parent.id, { name: to.name });
    } else {
      await context.files.copy(node.id, to.parent.id, { name: to.name });
    }
  });
}

async function printTree(context: BuiltinContext, node: FileSystemNode, prefix: string, depth: number) {
  const children = (await context.files.list(node.id)).filter((child) => !child.isHidden).sort(byName);

  for (const [index, child] of children.entries()) {
    const last = index === children.length - 1;

    context.stdout(`${prefix}${last ? "`-- " : "|-- "}${label(child)}\n`);

    if (child.type === "directory" && depth > 1) {
      await printTree(context, child, `${prefix}${last ? "    " : "|   "}`, depth - 1);
    }
  }
}

export const fileCommands: Builtin[] = [
  {
    name: "ls",
    summary: "List a directory",
    usage: "ls [-al] [path]...",
    async run(context) {
      const { flags, rest } = flagsOf(context.args);
      const paths = rest.length ? rest : ["."];
      const print = (nodes: FileSystemNode[]) => {
        for (const node of nodes.filter((entry) => flags.includes("a") || !entry.isHidden).sort(byName)) {
          context.stdout(
            flags.includes("l")
              ? `${String(node.type === "file" ? node.size : "-").padStart(8)}  ${node.updatedAt.slice(0, 16).replace("T", " ")}  ${label(node)}\n`
              : `${label(node)}\n`,
          );
        }
      };

      let status = 0;

      for (const input of paths) {
        const path = context.resolvePath(input);

        if (path === "/") {
          print(await context.files.list(null));
          continue;
        }

        status ||= await forEachNode("ls", context, [input], async (node) => {
          if (paths.length > 1 && node.type === "directory") {
            context.stdout(`${input}:\n`);
          }

          print(node.type === "directory" ? await context.files.list(node.id) : [node]);
        });
      }

      return status;
    },
  },
  {
    name: "cat",
    summary: "Print files or input",
    usage: "cat [file]...",
    async run(context) {
      if (!context.args.length) {
        // Typed lines are echoed back one by one, piped input passes through.
        if (!context.stdin.isTerminal) {
          context.stdout(await context.stdin.readAll());

          return 0;
        }

        for (let line = await context.stdin.readLine(); line !== null; line = await context.stdin.readLine()) {
          context.stdout(`${line}\n`);
        }

        return 0;
      }

      return forEachNode("cat", context, context.args, async (node) => {
        context.stdout((await context.files.readText(node.id)).content);
      });
    },
  },
  {
    name: "mkdir",
    summary: "Create directories",
    usage: "mkdir [-p] <dir>...",
    async run(context) {
      const { flags, rest } = flagsOf(context.args);
      let status = 0;

      for (const input of rest) {
        const path = context.resolvePath(input);

        try {
          if (flags.includes("p")) {
            await context.files.ensureDirectory(path);
            continue;
          }

          const parent = await context.files.resolve(parentPath(path));

          if (!parent) {
            throw new Error("No such directory");
          }

          await context.files.createDirectory(parent.id, baseName(path));
        } catch (error) {
          context.stderr(`mkdir: ${input}: ${(error as Error).message}\n`);
          status = 1;
        }
      }

      return status;
    },
  },
  {
    name: "touch",
    summary: "Create empty files",
    usage: "touch <file>...",
    async run({ args, files, resolvePath, stderr }) {
      let status = 0;

      for (const input of args) {
        const path = resolvePath(input);
        const parent = await files.resolve(parentPath(path));

        try {
          if (!parent) {
            throw new Error("No such directory");
          }

          if (!(await files.resolve(path))) {
            await files.createFile(parent.id, baseName(path));
          }
        } catch (error) {
          stderr(`touch: ${input}: ${(error as Error).message}\n`);
          status = 1;
        }
      }

      return status;
    },
  },
  {
    name: "rm",
    summary: "Delete for good (-r for folders)",
    usage: "rm [-r] <path>...",
    async run(context) {
      const { flags, rest } = flagsOf(context.args);

      return forEachNode("rm", context, rest, async (node) => {
        if (node.type === "directory" && !/[rR]/.test(flags)) {
          throw new Error("Is a directory (use -r)");
        }

        await context.files.remove(node.id);
      });
    },
  },
  {
    name: "trash",
    summary: "Move to the Trash",
    usage: "trash <path>...",
    async run(context) {
      return forEachNode("trash", context, context.args, async (node) => {
        await context.files.trash(node.id);
      });
    },
  },
  {
    name: "restore-file",
    summary: "Put back from the Trash",
    usage: "restore-file <path>...",
    async run(context) {
      return forEachNode("restore-file", context, context.args, async (node) => {
        await context.files.restore(node.id);
      });
    },
  },
  { name: "mv", summary: "Move or rename", usage: "mv <source> <destination>", run: (c) => transfer(c, "mv") },
  { name: "cp", summary: "Copy (-r for folders)", usage: "cp [-r] <source> <destination>", run: (c) => transfer(c, "cp") },
  {
    name: "tree",
    summary: "Show folders as a tree",
    usage: "tree [dir]",
    async run(context) {
      return forEachNode("tree", context, [context.args[0] ?? "."], async (node, input) => {
        context.stdout(`${input}\n`);
        await printTree(context, node, "", 3);
      });
    },
  },
];
