import type {
  DirectoryNode,
  FileNode,
  FileSystemNode,
} from "../../../../entities/file-system";
import { getExtension, getMimeType } from "../../../../entities/file-system";
import { buildDefaultDirectories, DIR_IDS, PROTECTED_IDS } from "./defaults";
import { FsError, toFsError } from "./errors";
import type { FsStorage, FsTransaction } from "./storage";
import { assertValidName, createTree, type FsTree } from "./tree";

export type FsChangeType =
  | "created"
  | "written"
  | "renamed"
  | "moved"
  | "trashed"
  | "restored"
  | "deleted"
  | "reset";

export type FsChange = {
  type: FsChangeType;
  ids: string[];
  /** Every path the change touched, before and after. */
  paths: string[];
  /** True when another browser tab made the change. */
  remote: boolean;
};

type Listener = (change: FsChange) => void | Promise<void>;

/** "error" rejects when the name is taken. "rename" picks a free name. */
export type ConflictPolicy = "error" | "rename";

type Outcome<T> = { value: T; change?: Omit<FsChange, "remote"> };

type ChangeChannel = {
  postMessage: (change: FsChange) => void;
  onmessage: ((event: { data: FsChange }) => void) | null;
};

const byteSize = (text: string) => new TextEncoder().encode(text).length;

function assertMutable(node: FileSystemNode) {
  if (PROTECTED_IDS.has(node.id)) {
    throw new FsError("protected", `${node.name} is a system folder and can't be changed.`);
  }
}

function assertParent(tree: FsTree, parentId: string) {
  return tree.requireDirectory(parentId);
}

function claimName(tree: FsTree, parentId: string, name: string, policy: ConflictPolicy, ignoreId?: string) {
  assertValidName(name);

  const free = tree.availableName(parentId, name, ignoreId);

  if (free !== name && policy === "error") {
    throw new FsError("exists", `"${name}" already exists.`);
  }

  return free;
}

function withName(node: FileSystemNode, name: string): FileSystemNode {
  if (node.type === "directory") {
    return { ...node, name, isHidden: name.startsWith(".") };
  }

  const extension = getExtension(name);

  return { ...node, name, extension, mimeType: getMimeType(extension), isHidden: name.startsWith(".") };
}

function buildFile(parentId: string, name: string, text: string): FileNode {
  const now = new Date().toISOString();
  const extension = getExtension(name);

  return {
    id: crypto.randomUUID(),
    name,
    type: "file",
    parentId,
    createdAt: now,
    updatedAt: now,
    isHidden: name.startsWith("."),
    extension,
    mimeType: getMimeType(extension),
    size: byteSize(text),
    version: 1,
  };
}

function buildDirectory(parentId: string, name: string): DirectoryNode {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    name,
    type: "directory",
    parentId,
    createdAt: now,
    updatedAt: now,
    isHidden: name.startsWith("."),
  };
}

const textContent = (nodeId: string, data: string) =>
  ({ nodeId, data, encoding: "utf-8", checksum: "" }) as const;

const MAX_TEXT_IMPORT = 2 * 1024 * 1024;

/** The text of a blob, or null when it isn't short, valid UTF-8 without zero bytes. */
async function asText(blob: Blob) {
  if (blob.size > MAX_TEXT_IMPORT) {
    return null;
  }

  try {
    const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(await blob.arrayBuffer());

    return text.includes("\0") ? null : text;
  } catch {
    return null;
  }
}

async function toBase64(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";

  // In pieces: a call can only take so many arguments.
  for (let start = 0; start < bytes.length; start += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  }

  return btoa(binary);
}

/**
 * The only writer of PortOS files. Every change reads the current tree and writes inside
 * one transaction, so two tabs or two apps can't overwrite each other's decisions.
 */
export function createFileService(storage: FsStorage, channel: ChangeChannel | null = null) {
  const listeners = new Set<Listener>();

  const emit = async (change: FsChange) => {
    for (const listener of listeners) {
      try {
        await listener(change);
      } catch (error) {
        console.error("A file change listener failed:", error);
      }
    }
  };

  if (channel) {
    channel.onmessage = (event) => void emit({ ...event.data, remote: true });
  }

  const read = async <T>(work: (tree: FsTree, tx: FsTransaction) => Promise<T> | T): Promise<T> => {
    try {
      return await storage.run("readonly", async (tx) => work(createTree(await tx.nodes()), tx));
    } catch (error) {
      throw toFsError(error);
    }
  };

  const mutate = async <T>(
    work: (tree: FsTree, tx: FsTransaction) => Promise<Outcome<T>>,
  ): Promise<T> => {
    let outcome: Outcome<T>;

    try {
      outcome = await storage.run("readwrite", async (tx) => work(createTree(await tx.nodes()), tx));
    } catch (error) {
      throw toFsError(error);
    }

    // Announced only after the commit.
    if (outcome.change) {
      const change = { ...outcome.change, remote: false };

      channel?.postMessage(change);
      await emit(change);
    }

    return outcome.value;
  };

  const writeExisting = async (tree: FsTree, tx: FsTransaction, node: FileNode, text: string) => {
    const next: FileNode = {
      ...node,
      size: byteSize(text),
      version: node.version + 1,
      updatedAt: new Date().toISOString(),
    };

    delete next.binary;
    await tx.putNode(next);
    await tx.putContent(textContent(node.id, text));

    return {
      value: next,
      change: { type: "written" as const, ids: [node.id], paths: [tree.pathOf(node.id)] },
    };
  };

  const createIn = async (tree: FsTree, tx: FsTransaction, node: FileSystemNode, text?: string) => {
    await tx.putNode(node);

    if (node.type === "file") {
      await tx.putContent(textContent(node.id, text ?? ""));
    }

    const parentPath = node.parentId ? tree.pathOf(node.parentId) : "";

    return { type: "created" as const, ids: [node.id], paths: [`${parentPath}/${node.name}`] };
  };

  const relocate = async (
    tree: FsTree,
    tx: FsTransaction,
    node: FileSystemNode,
    next: FileSystemNode,
    type: FsChangeType,
  ): Promise<Outcome<FileSystemNode>> => {
    const updated = { ...next, updatedAt: new Date().toISOString() } as FileSystemNode;
    const before = tree.pathOf(node.id);
    const after = `${updated.parentId ? tree.pathOf(updated.parentId) : ""}/${updated.name}`;

    await tx.putNode(updated);

    return {
      value: updated,
      change: { type, ids: [node.id, ...tree.descendants(node.id).map((child) => child.id)], paths: [before, after] },
    };
  };

  const removeSubtree = async (tree: FsTree, tx: FsTransaction, node: FileSystemNode) => {
    const all = [node, ...tree.descendants(node.id)];

    for (const entry of all) {
      await tx.remove(entry.id);
    }

    return { type: "deleted" as const, ids: all.map((entry) => entry.id), paths: [tree.pathOf(node.id)] };
  };

  const copyInto = async (
    tree: FsTree,
    tx: FsTransaction,
    source: FileSystemNode,
    parentId: string,
    name: string,
  ): Promise<FileSystemNode> => {
    const now = new Date().toISOString();
    const copy = {
      ...source,
      id: crypto.randomUUID(),
      parentId,
      createdAt: now,
      updatedAt: now,
      ...(source.type === "file" ? { version: 1 } : {}),
    } as FileSystemNode;
    delete copy.trashedFrom;

    const named = withName(copy, name);

    await tx.putNode(named);

    if (source.type === "file") {
      const content = await tx.content(source.id);

      await tx.putContent(content ? { ...content, nodeId: named.id } : textContent(named.id, ""));
    } else {
      for (const child of tree.list(source.id)) {
        await copyInto(tree, tx, child, named.id, child.name);
      }
    }

    return named;
  };

  return {
    isPersistent: () => storage.isPersistent(),

    subscribe(listener: Listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },

    /** Creates the system folders that are missing. Safe to call on every boot. */
    init: () =>
      mutate(async (tree, tx) => {
        const created: string[] = [];

        for (const directory of buildDefaultDirectories(new Date().toISOString())) {
          if (tree.byId.has(directory.id)) {
            continue;
          }

          // A folder the user made with this name is kept under another one.
          const clash = tree.find(directory.parentId, directory.name);

          if (clash) {
            await tx.putNode(withName(clash, `${clash.name} (old)`));
          }

          await tx.putNode(directory);
          created.push(directory.id);
        }

        return {
          value: undefined,
          change: created.length ? { type: "created", ids: created, paths: [] } : undefined,
        };
      }),

    snapshot: () => read((tree) => [...tree.byId.values()]),
    stat: (id: string) => read((tree) => tree.byId.get(id) ?? null),
    resolve: (path: string) => read((tree) => tree.resolve(path)),
    pathOf: (id: string) => read((tree) => (tree.byId.has(id) ? tree.pathOf(id) : null)),
    list: (directoryId: string | null) => read((tree) => tree.list(directoryId)),
    isTrashed: (id: string) => read((tree) => tree.isInside(id, DIR_IDS.trash)),

    /** The node and its content as they were at the same moment. */
    readText: (id: string) =>
      read(async (tree, tx) => {
        const node = tree.require(id);

        if (node.type !== "file") {
          throw new FsError("is-a-directory", `${node.name} is a folder.`);
        }

        const content = (await tx.content(id))?.data ?? "";

        if (typeof content !== "string") {
          throw new FsError("invalid", `${node.name} isn't a text file.`);
        }

        return { node, content, trashed: tree.isInside(id, DIR_IDS.trash) };
      }),

    /** The bytes of any file. */
    readBlob: (id: string) =>
      read(async (tree, tx) => {
        const node = tree.require(id);

        if (node.type !== "file") {
          throw new FsError("is-a-directory", `${node.name} is a folder.`);
        }

        const data = (await tx.content(id))?.data ?? "";

        return { node, blob: new Blob([data], { type: node.mimeType }) };
      }),

    /** Adds a file from outside. Short UTF-8 text is kept as text, so it can be edited. */
    importFile: async (parentId: string, name: string, data: Blob, onConflict: ConflictPolicy = "error") => {
      // Read before the transaction: it closes if it waits for anything else.
      const text = await asText(data);

      return mutate(async (tree, tx) => {
        assertParent(tree, parentId);

        const node: FileNode = {
          ...buildFile(parentId, claimName(tree, parentId, name, onConflict), text ?? ""),
          ...(text === null ? { size: data.size, binary: true } : {}),
        };

        await tx.putNode(node);
        await tx.putContent(
          text === null ? { nodeId: node.id, data, encoding: "binary", checksum: "" } : textContent(node.id, text),
        );

        return {
          value: node,
          change: { type: "created", ids: [node.id], paths: [`${tree.pathOf(parentId)}/${node.name}`] },
        };
      });
    },

    createFile: (parentId: string, name: string, text = "", onConflict: ConflictPolicy = "error") =>
      mutate(async (tree, tx) => {
        assertParent(tree, parentId);

        const node = buildFile(parentId, claimName(tree, parentId, name, onConflict), text);

        return { value: node, change: await createIn(tree, tx, node, text) };
      }),

    createDirectory: (parentId: string, name: string, onConflict: ConflictPolicy = "error") =>
      mutate(async (tree, tx) => {
        assertParent(tree, parentId);

        const node = buildDirectory(parentId, claimName(tree, parentId, name, onConflict));

        return { value: node, change: await createIn(tree, tx, node) };
      }),

    /** Creates every missing folder of `path` and returns the last one. */
    ensureDirectory: (path: string) =>
      mutate(async (tree, tx) => {
        const nodes = [...tree.byId.values()];
        const created: string[] = [];
        let current = tree;
        let parent = null as FileSystemNode | null;

        for (const segment of path.split("/").filter(Boolean)) {
          let next: FileSystemNode | undefined = current.list(parent?.id ?? null).find((node) => node.name === segment);

          if (!next) {
            if (!parent) {
              throw new FsError("protected", "New folders can't be created at the top level.");
            }

            assertValidName(segment);
            next = { ...buildDirectory(parent.id, segment), isHidden: parent.isHidden };
            await tx.putNode(next);
            nodes.push(next);
            created.push(next.id);
            current = createTree(nodes);
          }

          if (next.type !== "directory") {
            throw new FsError("not-a-directory", `${next.name} is not a folder.`);
          }

          parent = next;
        }

        if (!parent) {
          throw new FsError("invalid", "A folder path is required.");
        }

        return {
          value: parent as DirectoryNode,
          change: created.length
            ? { type: "created", ids: created, paths: [current.pathOf(parent.id)] }
            : undefined,
        };
      }),

    /**
     * Replaces a file's content. With `expectedVersion`, fails with "conflict" when
     * someone else saved first.
     */
    write: (id: string, text: string, options: { expectedVersion?: number } = {}) =>
      mutate<FileNode>(async (tree, tx) => {
        const node = tree.require(id);

        if (node.type !== "file") {
          throw new FsError("is-a-directory", `${node.name} is a folder.`);
        }

        if (options.expectedVersion !== undefined && node.version !== options.expectedVersion) {
          throw new FsError("conflict", `${node.name} was changed somewhere else.`);
        }

        return writeExisting(tree, tx, node, text);
      }),

    /** Writes `name` inside a folder, creating the file when it isn't there yet. */
    writeFileIn: (parentId: string, name: string, text: string, options: { append?: boolean } = {}) =>
      mutate<FileNode>(async (tree, tx) => {
        assertParent(tree, parentId);

        const existing = tree.find(parentId, name);

        if (!existing) {
          assertValidName(name);

          const node = buildFile(parentId, name, text);

          return { value: node, change: await createIn(tree, tx, node, text) };
        }

        if (existing.type !== "file") {
          throw new FsError("is-a-directory", `${existing.name} is a folder.`);
        }

        const before = options.append ? ((await tx.content(existing.id))?.data ?? "") : "";

        if (typeof before !== "string") {
          throw new FsError("invalid", `${existing.name} isn't a text file.`);
        }

        return writeExisting(tree, tx, existing, before + text);
      }),

    rename: (id: string, name: string, onConflict: ConflictPolicy = "error") =>
      mutate<FileSystemNode>(async (tree, tx) => {
        const node = tree.require(id);

        assertMutable(node);

        const next = claimName(tree, node.parentId!, name, onConflict, id);

        return next === node.name
          ? { value: node }
          : relocate(tree, tx, node, withName(node, next), "renamed");
      }),

    move: (id: string, parentId: string, options: { name?: string; onConflict?: ConflictPolicy } = {}) =>
      mutate<FileSystemNode>(async (tree, tx) => {
        const node = tree.require(id);

        assertMutable(node);
        assertParent(tree, parentId);

        if (parentId === id || tree.isInside(parentId, id)) {
          throw new FsError("invalid", "A folder can't be moved into itself.");
        }

        const name = claimName(tree, parentId, options.name ?? node.name, options.onConflict ?? "error", id);

        if (parentId === node.parentId && name === node.name) {
          return { value: node };
        }

        const next = withName({ ...node, parentId }, name);

        if (parentId !== DIR_IDS.trash && !tree.isInside(parentId, DIR_IDS.trash)) {
          delete next.trashedFrom;
        }

        return relocate(tree, tx, node, next, "moved");
      }),

    copy: (id: string, parentId: string, options: { name?: string; onConflict?: ConflictPolicy } = {}) =>
      mutate(async (tree, tx) => {
        const source = tree.require(id);

        assertParent(tree, parentId);

        if (parentId === id || tree.isInside(parentId, id)) {
          throw new FsError("invalid", "A folder can't be copied into itself.");
        }

        const name = claimName(tree, parentId, options.name ?? source.name, options.onConflict ?? "error");
        const copy = await copyInto(tree, tx, source, parentId, name);

        return {
          value: copy,
          change: { type: "created", ids: [copy.id], paths: [`${tree.pathOf(parentId)}/${name}`] },
        };
      }),

    /** Moves to the Trash, from where `restore` can bring it back. */
    trash: (id: string) =>
      mutate<FileSystemNode>(async (tree, tx) => {
        const node = tree.require(id);

        assertMutable(node);

        if (tree.isInside(id, DIR_IDS.trash)) {
          return { value: node };
        }

        const next = {
          ...withName({ ...node, parentId: DIR_IDS.trash }, tree.availableName(DIR_IDS.trash, node.name)),
          trashedFrom: { parentId: node.parentId!, name: node.name },
        };

        return relocate(tree, tx, node, next, "trashed");
      }),

    restore: (id: string) =>
      mutate<FileSystemNode>(async (tree, tx) => {
        const node = tree.require(id);

        if (!tree.isInside(id, DIR_IDS.trash)) {
          return { value: node };
        }

        const origin = node.trashedFrom;
        const originStillThere =
          origin !== undefined &&
          tree.byId.get(origin.parentId)?.type === "directory" &&
          !tree.isInside(origin.parentId, DIR_IDS.trash);
        const parentId = originStillThere ? origin.parentId : DIR_IDS.documents;
        const name = tree.availableName(parentId, origin?.name ?? node.name);
        const next = withName({ ...node, parentId }, name);

        delete next.trashedFrom;

        return relocate(tree, tx, node, next, "restored");
      }),

    /** Deletes for good. */
    remove: (id: string) =>
      mutate(async (tree, tx) => {
        const node = tree.require(id);

        assertMutable(node);

        return { value: undefined, change: await removeSubtree(tree, tx, node) };
      }),

    emptyTrash: () =>
      mutate(async (tree, tx) => {
        const removed: string[] = [];

        for (const child of tree.list(DIR_IDS.trash)) {
          removed.push(...(await removeSubtree(tree, tx, child)).ids);
        }

        return { value: undefined, change: { type: "deleted", ids: removed, paths: ["/Trash"] } };
      }),

    getMeta: (key: string) => read((_tree, tx) => tx.meta(key)),
    setMeta: (key: string, value: unknown) =>
      mutate(async (_tree, tx) => ({ value: await tx.putMeta(key, value) })),

    /** Everything, as plain data: bytes are written out in base64. */
    exportAll: async () => {
      const all = await read(async (tree, tx) => {
        const nodes = [...tree.byId.values()];
        const contents = [];

        for (const node of nodes) {
          if (node.type === "file") {
            contents.push(await tx.content(node.id));
          }
        }

        return { nodes, contents: contents.filter((content) => content !== undefined) };
      });

      return {
        nodes: all.nodes,
        contents: await Promise.all(
          all.contents.map(async (content) =>
            typeof content.data === "string"
              ? content
              : { ...content, data: await toBase64(content.data), encoding: "base64" },
          ),
        ),
      };
    },

    clearAll: () =>
      mutate(async (_tree, tx) => {
        await tx.clear();

        return { value: undefined, change: { type: "reset", ids: [], paths: [] } };
      }),
  };
}

export type FileService = ReturnType<typeof createFileService>;
