export const HOME = "/Documents";

export function absolutePath(cwd: string, input: string) {
  const full = input.startsWith("/")
    ? input
    : input === "~" || input.startsWith("~/")
      ? `${HOME}${input.slice(1)}`
      : `${cwd}/${input}`;
  const parts: string[] = [];

  for (const part of full.split("/")) {
    if (part === "..") {
      parts.pop();
    } else if (part && part !== ".") {
      parts.push(part);
    }
  }

  return `/${parts.join("/")}`;
}

export const baseName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
export const parentPath = (path: string) => path.slice(0, path.lastIndexOf("/")) || "/";
