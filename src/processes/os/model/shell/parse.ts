/** Turns a command line into pipelines. Variables are expanded later, at run time. */
export type WordPart = { text: string; quoted: boolean } | { variable: string };
export type Word = WordPart[];

export type Redirect =
  | { fd: 0; target: Word }
  | { fd: 1 | 2; target: Word; append: boolean }
  /** 2>&1 */
  | { fd: 2; toStdout: true };

export type SimpleCommand = { words: Word[]; redirects: Redirect[] };
export type Operator = ";" | "&&" | "||";
export type Statement = { pipeline: SimpleCommand[]; next: Operator };

export class ShellSyntaxError extends Error {}

type Token = { operator: string } | { word: Word };

const OPERATORS = ["2>&1", "2>>", "&&", "||", ">>", "2>", "|", ";", ">", "<"];
const VARIABLE = /^\$(\?|\{[A-Za-z_]\w*\}|[A-Za-z_]\w*)/;

function tokenize(line: string): Token[] {
  const tokens: Token[] = [];
  let word: Word | null = null;
  let index = 0;

  const add = (text: string, quoted: boolean) => {
    word ??= [];

    const last = word.at(-1);

    if (last && "text" in last && last.quoted === quoted) {
      last.text += text;
    } else {
      word.push({ text, quoted });
    }
  };

  const addVariable = () => {
    const match = VARIABLE.exec(line.slice(index));

    if (!match) {
      return false;
    }

    word ??= [];
    word.push({ variable: match[1].replace(/[{}]/g, "") });
    index += match[0].length;

    return true;
  };

  const flush = () => {
    if (word) {
      tokens.push({ word });
      word = null;
    }
  };

  while (index < line.length) {
    const char = line[index];

    if (char === " " || char === "\t") {
      flush();
      index += 1;
      continue;
    }

    if (char === "#" && !word) {
      break;
    }

    // "2>" is a redirect only where a word starts.
    const operator = OPERATORS.find((entry) => line.startsWith(entry, index) && !(entry.startsWith("2") && word));

    if (operator) {
      flush();
      tokens.push({ operator });
      index += operator.length;
      continue;
    }

    if (char === "'") {
      const end = line.indexOf("'", index + 1);

      if (end < 0) {
        throw new ShellSyntaxError("unterminated quote");
      }

      add(line.slice(index + 1, end), true);
      index = end + 1;
    } else if (char === '"') {
      add("", true);
      index += 1;

      while (index < line.length && line[index] !== '"') {
        if (line[index] === "\\" && '"\\$'.includes(line[index + 1] ?? " ")) {
          add(line[index + 1], true);
          index += 2;
        } else if (line[index] !== "$" || !addVariable()) {
          add(line[index], true);
          index += 1;
        }
      }

      if (line[index] !== '"') {
        throw new ShellSyntaxError("unterminated quote");
      }

      index += 1;
    } else if (char === "\\") {
      add(line[index + 1] ?? "", true);
      index += 2;
    } else if (char !== "$" || !addVariable()) {
      add(char, false);
      index += 1;
    }
  }

  flush();

  return tokens;
}

export function parseLine(line: string): Statement[] {
  const tokens = tokenize(line);
  const statements: Statement[] = [];
  let pipeline: SimpleCommand[] = [];
  let command: SimpleCommand = { words: [], redirects: [] };

  const unexpected = (near: string) => new ShellSyntaxError(`syntax error near "${near}"`);

  const endCommand = (near: string) => {
    if (!command.words.length && !command.redirects.length) {
      throw unexpected(near);
    }

    pipeline.push(command);
    command = { words: [], redirects: [] };
  };

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];

    if ("word" in token) {
      command.words.push(token.word);
      continue;
    }

    const { operator } = token;

    if (operator === "|") {
      endCommand(operator);
    } else if (operator === ";" || operator === "&&" || operator === "||") {
      endCommand(operator);
      statements.push({ pipeline, next: operator });
      pipeline = [];
    } else if (operator === "2>&1") {
      command.redirects.push({ fd: 2, toStdout: true });
    } else {
      const target = tokens[(index += 1)];

      if (!target || !("word" in target)) {
        throw unexpected(operator);
      }

      command.redirects.push(
        operator === "<"
          ? { fd: 0, target: target.word }
          : { fd: operator.startsWith("2") ? 2 : 1, target: target.word, append: operator.endsWith(">>") },
      );
    }
  }

  if (command.words.length || command.redirects.length) {
    pipeline.push(command);
  } else if (pipeline.length) {
    throw unexpected("|");
  }

  if (pipeline.length) {
    statements.push({ pipeline, next: ";" });
  } else if (statements.length && statements.at(-1)!.next !== ";") {
    throw unexpected(statements.at(-1)!.next);
  }

  return statements;
}

/** Quotes a name so that it can be typed back as one word. */
export function quoteWord(text: string) {
  return /^[\w@%+=:,./~-]+$/.test(text) ? text : `"${text.replace(/["\\$]/g, "\\$&")}"`;
}
