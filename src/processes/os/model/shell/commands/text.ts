import type { Builtin, BuiltinContext } from "../shell";

/** The text of the named files, or of standard input. */
async function input({ files, stdin, resolvePath }: BuiltinContext, paths: string[]) {
  if (!paths.length) {
    return stdin.readAll();
  }

  let text = "";

  for (const path of paths) {
    const node = await files.resolve(resolvePath(path));

    if (node?.type !== "file") {
      throw new Error(`${path}: No such file`);
    }

    text += (await files.readText(node.id)).content;
  }

  return text;
}

const linesOf = (text: string) => (text ? text.replace(/\n$/, "").split("\n") : []);

function slice(name: "head" | "tail"): Builtin {
  return {
    name,
    summary: `Print the ${name === "head" ? "first" : "last"} lines`,
    usage: `${name} [-n count] [file]...`,
    async run(context) {
      const args = [...context.args];
      const count = args[0] === "-n" ? Number(args.splice(0, 2)[1]) : 10;

      if (!Number.isInteger(count) || count < 0) {
        context.stderr(`${name}: invalid line count\n`);

        return 2;
      }

      const lines = linesOf(await input(context, args));
      const kept = name === "head" ? lines.slice(0, count) : lines.slice(Math.max(0, lines.length - count));

      context.stdout(kept.map((line) => `${line}\n`).join(""));

      return 0;
    },
  };
}

export const textCommands: Builtin[] = [
  {
    name: "grep",
    summary: "Print matching lines",
    usage: "grep [-ivn] <pattern> [file]...",
    async run(context) {
      const flags = context.args.filter((arg) => /^-[ivn]+$/.test(arg)).join("");
      const [pattern, ...paths] = context.args.filter((arg) => !/^-[ivn]+$/.test(arg));

      if (pattern === undefined) {
        context.stderr("usage: grep [-ivn] <pattern> [file]...\n");

        return 2;
      }

      const needle = flags.includes("i") ? pattern.toLowerCase() : pattern;
      let found = false;

      linesOf(await input(context, paths)).forEach((line, index) => {
        const matches = (flags.includes("i") ? line.toLowerCase() : line).includes(needle);

        if (matches !== flags.includes("v")) {
          found = true;
          context.stdout(`${flags.includes("n") ? `${index + 1}:` : ""}${line}\n`);
        }
      });

      return found ? 0 : 1;
    },
  },
  {
    name: "wc",
    summary: "Count lines, words and bytes",
    usage: "wc [-lwc] [file]...",
    async run(context) {
      const flags = context.args.filter((arg) => /^-[lwc]+$/.test(arg)).join("");
      const text = await input(context, context.args.filter((arg) => !/^-[lwc]+$/.test(arg)));
      const counts = [
        ["l", text.split("\n").length - 1],
        ["w", text.split(/\s+/).filter(Boolean).length],
        ["c", new TextEncoder().encode(text).length],
      ] as const;

      context.stdout(
        `${counts
          .filter(([flag]) => !flags || flags.includes(flag))
          .map(([, count]) => count)
          .join(" ")}\n`,
      );

      return 0;
    },
  },
  slice("head"),
  slice("tail"),
  {
    name: "sort",
    summary: "Sort lines",
    usage: "sort [-r] [file]...",
    async run(context) {
      const reverse = context.args[0] === "-r";
      const lines = linesOf(await input(context, reverse ? context.args.slice(1) : context.args)).sort((a, b) =>
        a.localeCompare(b),
      );

      context.stdout((reverse ? lines.reverse() : lines).map((line) => `${line}\n`).join(""));

      return 0;
    },
  },
  {
    name: "uniq",
    summary: "Drop repeated lines",
    usage: "uniq [file]",
    async run(context) {
      const lines = linesOf(await input(context, context.args));

      context.stdout(
        lines
          .filter((line, index) => line !== lines[index - 1])
          .map((line) => `${line}\n`)
          .join(""),
      );

      return 0;
    },
  },
  {
    name: "tee",
    summary: "Print input and save it",
    usage: "tee <file>",
    async run(context) {
      const text = await context.stdin.readAll();
      const path = context.args[0] && context.resolvePath(context.args[0]);

      if (path) {
        const slash = path.lastIndexOf("/");
        const parent = await context.files.resolve(path.slice(0, slash) || "/");

        if (!parent) {
          throw new Error(`${context.args[0]}: No such directory`);
        }

        await context.files.writeFileIn(parent.id, path.slice(slash + 1), text);
      }

      context.stdout(text);

      return 0;
    },
  },
];
