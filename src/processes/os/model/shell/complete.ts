import { quoteWord } from "./parse";
import { absolutePath } from "./paths";
import type { Shell, ShellSession } from "./shell";
import type { FileService } from "../files/file-service";

export type Completion = {
  /** The line with the last word completed as far as it can be. */
  line: string;
  /** What it could be, when there is more than one answer. */
  options: string[];
};

function commonPrefix(values: string[]) {
  return values.reduce((prefix, value) => {
    let length = 0;

    while (length < prefix.length && prefix[length] === value[length]) {
      length += 1;
    }

    return prefix.slice(0, length);
  }, values[0] ?? "");
}

/** Where the last word starts, allowing for spaces inside quotes and after backslashes. */
function lastWordStart(line: string) {
  let start = 0;
  let quote = "";

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];

    if (char === "\\" && quote !== "'") {
      index += 1;
    } else if (quote) {
      quote = char === quote ? "" : quote;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (" |;<>&".includes(char)) {
      start = index + 1;
    }
  }

  return start;
}

export async function completeLine(
  line: string,
  shell: Shell,
  session: ShellSession,
  files: FileService,
): Promise<Completion> {
  const start = lastWordStart(line);
  const before = line.slice(0, start);
  const typed = line.slice(start).replace(/\\(.)/g, "$1").replace(/["']/g, "");
  const isCommand = !before.trim() || /[|;&]\s*$/.test(before);

  let matches: Array<{ text: string; label: string; open: boolean }>;

  if (isCommand && !typed.includes("/")) {
    matches = shell
      .commands()
      .filter((command) => command.name.startsWith(typed))
      .map((command) => ({ text: command.name, label: command.name, open: false }));
  } else {
    const slash = typed.lastIndexOf("/");
    const directory = typed.slice(0, slash + 1);
    const prefix = typed.slice(slash + 1);
    const path = absolutePath(await shell.cwdPath(session), directory || ".");
    const parent = path === "/" ? null : await files.resolve(path);

    if (path !== "/" && !parent) {
      return { line, options: [] };
    }

    matches = (await files.list(parent?.id ?? null))
      .filter((node) => node.name.startsWith(prefix) && (prefix.startsWith(".") || !node.isHidden))
      .map((node) => ({
        text: `${directory}${node.name}${node.type === "directory" ? "/" : ""}`,
        label: `${node.name}${node.type === "directory" ? "/" : ""}`,
        open: node.type === "directory",
      }));
  }

  if (!matches.length) {
    return { line, options: [] };
  }

  if (matches.length === 1) {
    const [only] = matches;

    // A folder stays open so that the next Tab can continue into it.
    const word = quoteWord(only.text);
    const finished = only.open && word.endsWith('"') ? word.slice(0, -1) : word;

    return { line: `${before}${finished}${only.open ? "" : " "}`, options: [] };
  }

  const shared = commonPrefix(matches.map((match) => match.text));
  const quoted = quoteWord(shared);

  return {
    line:
      shared.length > typed.length
        ? `${before}${quoted.endsWith('"') ? quoted.slice(0, -1) : quoted}`
        : line,
    options: matches.map((match) => match.label).sort(),
  };
}
