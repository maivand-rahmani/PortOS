import type { FileNode } from "../../../../entities/file-system";
import { files } from "./index";

// Path helpers for the settings and history files that apps keep under /System.

function split(path: string) {
  const slash = path.lastIndexOf("/");

  return { directory: path.slice(0, slash), name: path.slice(slash + 1) };
}

export async function readTextAtPath(path: string): Promise<string | null> {
  const node = await files.resolve(path);

  return node?.type === "file" ? (await files.readText(node.id)).content : null;
}

export async function writeTextAtPath(path: string, text: string): Promise<FileNode> {
  const { directory, name } = split(path);
  const parent = await files.ensureDirectory(directory);

  return files.writeFileIn(parent.id, name, text);
}

export async function readJsonAtPath<T>(path: string): Promise<T | null> {
  const text = await readTextAtPath(path);

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function writeJsonAtPath(path: string, value: unknown) {
  return writeTextAtPath(path, JSON.stringify(value, null, 2));
}
