import type { AbsolutePath, FileSystemNode } from "../../../../entities/file-system";
import { FsError } from "./errors";

const INVALID_NAME_CHARS = /[/\\:*?"<>|\u0000-\u001f]/;

/** An in-memory index of the nodes read by one transaction. */
export function createTree(nodes: FileSystemNode[]) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const children = new Map<string | null, FileSystemNode[]>();

  for (const node of nodes) {
    const siblings = children.get(node.parentId);

    if (siblings) {
      siblings.push(node);
    } else {
      children.set(node.parentId, [node]);
    }
  }

  const list = (parentId: string | null) => children.get(parentId) ?? [];

  const require = (id: string) => {
    const node = byId.get(id);

    if (!node) {
      throw new FsError("not-found", "The file no longer exists.");
    }

    return node;
  };

  const requireDirectory = (id: string) => {
    const node = require(id);

    if (node.type !== "directory") {
      throw new FsError("not-a-directory", `${node.name} is not a folder.`);
    }

    return node;
  };

  const find = (parentId: string | null, name: string) =>
    list(parentId).find((node) => node.name === name) ??
    list(parentId).find((node) => node.name.toLowerCase() === name.toLowerCase());

  const pathOf = (id: string): AbsolutePath => {
    const names: string[] = [];

    for (let node = byId.get(id); node; node = node.parentId ? byId.get(node.parentId) : undefined) {
      names.unshift(node.name);
    }

    return `/${names.join("/")}`;
  };

  const resolve = (path: string): FileSystemNode | null => {
    let current = null as FileSystemNode | null;

    for (const segment of path.split("/").filter(Boolean)) {
      const next: FileSystemNode | undefined = list(current?.id ?? null).find((node) => node.name === segment);

      if (!next) {
        return null;
      }

      current = next;
    }

    return current;
  };

  const descendants = (id: string): FileSystemNode[] =>
    list(id).flatMap((child) => [child, ...descendants(child.id)]);

  const isInside = (id: string, ancestorId: string) => {
    for (let node = byId.get(id); node?.parentId; node = byId.get(node.parentId)) {
      if (node.parentId === ancestorId) {
        return true;
      }
    }

    return false;
  };

  const availableName = (parentId: string, name: string, ignoreId?: string) => {
    const taken = new Set(
      list(parentId)
        .filter((node) => node.id !== ignoreId)
        .map((node) => node.name.toLowerCase()),
    );
    const dot = name.lastIndexOf(".");
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : "";
    let candidate = name;

    for (let index = 2; taken.has(candidate.toLowerCase()); index += 1) {
      candidate = `${stem} ${index}${extension}`;
    }

    return candidate;
  };

  return { byId, list, require, requireDirectory, find, pathOf, resolve, descendants, isInside, availableName };
}

export type FsTree = ReturnType<typeof createTree>;

export function assertValidName(name: string) {
  if (!name.trim() || name === "." || name === "..") {
    throw new FsError("invalid", "A name is required.");
  }

  if (name.length > 255 || INVALID_NAME_CHARS.test(name)) {
    throw new FsError("invalid", `"${name}" contains characters that names can't use.`);
  }
}
