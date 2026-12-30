/**
 * Keeps the PortOS files and the Linux folder the same, in both directions.
 *
 * It remembers what both sides looked like after the last pass, so it can tell which side
 * changed. Nothing is ever lost: a delete made in Linux goes to the Trash, and when both
 * sides changed a file, the Linux text is saved beside it as "name (Linux copy)".
 */
import { FsError, type FileService } from "../files";

import { isCopyable, type Guest, type GuestEntry } from "./guest";
import { readHostTree, type HostEntry } from "./host";
import { copyPath, depth, isUnder, nameOf, parentOf } from "./paths";

type Synced = { type: "file" | "dir"; id: string; version: number; ino: number; text: string };

const NOT_COPIED = "not copied to PortOS, it isn't a text file under 2 MB.";

type Pass = {
  host: Map<string, HostEntry>;
  guest: Map<string, GuestEntry>;
};

export function createFileSync(files: FileService, guest: Guest) {
  /** What both sides agreed on, by path. */
  const synced = new Map<string, Synced>();
  let running: Promise<string[]> | null = null;

  const read = async (): Promise<Pass> => ({ host: await readHostTree(files), guest: await guest.snapshot() });
  const hostText = async (id: string) => (await files.readText(id)).content;

  const remember = async (path: string, id: string, text: string) => {
    const node = await files.stat(id);
    const ino = guest.inodeOf(path);

    if (node && ino !== undefined) {
      synced.set(path, {
        type: node.type === "directory" ? "dir" : "file",
        id,
        version: node.type === "file" ? node.version : 0,
        ino,
        text,
      });
    }
  };

  const hostFolderId = (host: Pass["host"], path: string) => {
    const folder = host.get(parentOf(path));

    if (!parentOf(path) || folder?.type !== "dir") {
      throw new FsError("protected", "Put new files inside a folder such as Documents.");
    }

    return folder.id;
  };

  const createOnHost = async (host: Pass["host"], path: string, entry: GuestEntry) => {
    const parentId = hostFolderId(host, path);
    const node =
      entry.type === "dir"
        ? await files.createDirectory(parentId, nameOf(path))
        : await files.createFile(parentId, nameOf(path), entry.text ?? "");

    host.set(path, { type: entry.type, id: node.id, version: node.type === "file" ? node.version : 0 });
    await remember(path, node.id, entry.text ?? "");
  };

  /** A folder that is new in Linux has to exist in PortOS before something moves into it. */
  const ensureHostFolder = async (pass: Pass, path: string): Promise<void> => {
    const entry = pass.guest.get(path);

    if (path && !pass.host.has(path) && entry?.type === "dir" && !synced.has(path)) {
      await ensureHostFolder(pass, parentOf(path));
      await createOnHost(pass.host, path, entry);
    }
  };

  /** Both sides have different text: PortOS keeps the name, Linux's text moves to a copy. */
  const keepBoth = async (pass: Pass, path: string, id: string, linuxText: string) => {
    const copy = copyPath(path, (candidate) => pass.host.has(candidate) || pass.guest.has(candidate));
    const text = await hostText(id);

    await guest.writeFile(copy, linuxText);
    await createOnHost(pass.host, copy, { type: "file", ino: -1, text: linuxText });
    await guest.writeFile(path, text);
    await remember(path, id, text);
  };

  const carry = (from: string, to: string) => {
    for (const [path, entry] of [...synced]) {
      if (path === from || isUnder(path, from)) {
        synced.delete(path);
        synced.set(to + path.slice(from.length), entry);
      }
    }
  };

  /** Applies one rename or move. Returns false when there is none left. */
  const moveOne = async (failed: Set<string>, issues: string[]) => {
    const pass = await read();
    const hostPaths = new Map([...pass.host].map(([path, entry]) => [entry.id, path]));
    const guestPaths = new Map([...pass.guest].map(([path, entry]) => [entry.ino, path]));

    for (const [path, base] of [...synced].sort(([a], [b]) => depth(a) - depth(b))) {
      const onHost = hostPaths.get(base.id);
      const onGuest = pass.guest.has(path) ? path : guestPaths.get(base.ino);

      if (failed.has(path) || !onHost || !onGuest || (onHost === path && onGuest === path)) {
        continue;
      }

      try {
        if (onHost !== path) {
          await guest.move(onGuest, onHost);
          carry(path, onHost);
        } else {
          await ensureHostFolder(pass, parentOf(onGuest));
          await files.move(base.id, hostFolderId(pass.host, onGuest), { name: nameOf(onGuest) });
          carry(path, onGuest);
        }

        return true;
      } catch (error) {
        failed.add(path);
        issues.push(`${path}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    return false;
  };

  const attempt = async (path: string, issues: string[], work: () => Promise<void>) => {
    try {
      await work();
    } catch (error) {
      issues.push(`${path}: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  /** Things that were on both sides last time: updates and deletes. Deepest first. */
  const reconcileKnown = async (pass: Pass, issues: string[]) => {
    const goneFolders: string[] = [];

    // A folder deleted in Linux goes to the Trash as one piece when PortOS didn't touch it.
    for (const [path, base] of [...synced].sort(([a], [b]) => depth(a) - depth(b))) {
      const inside = [...pass.host].filter(([other]) => isUnder(other, path));
      const untouched = inside.every(([other, entry]) => synced.get(other)?.version === entry.version);

      if (base.type === "dir" && !pass.guest.has(path) && pass.host.has(path) && untouched) {
        if (!goneFolders.some((folder) => isUnder(path, folder))) {
          await attempt(path, issues, async () => {
            goneFolders.push(path);
            // A refused delete (a system folder) is forgotten, so the folder comes back in Linux.
            for (const other of [path, ...inside.map(([name]) => name)]) {
              synced.delete(other);
              pass.host.delete(other);
            }
            await files.trash(base.id);
          });
        }
      }
    }

    for (const [path, base] of [...synced].sort(([a], [b]) => depth(b) - depth(a))) {
      await attempt(path, issues, async () => {
        const onHost = pass.host.get(path);
        const onGuest = pass.guest.get(path);
        const host = onHost?.id === base.id ? onHost : undefined;
        const linux = onGuest?.type === base.type ? onGuest : undefined;
        const hostChanged = !!host && host.version !== base.version;
        const linuxChanged = !!linux && base.type === "file" && linux.text !== base.text;

        if (!host && !linux) {
          synced.delete(path);
        } else if (!host) {
          const kept = linuxChanged || (base.type === "dir" && [...pass.guest.keys()].some((other) => isUnder(other, path)));

          if (!kept) {
            await guest.remove(path);
            pass.guest.delete(path);
          }

          synced.delete(path);
        } else if (!linux) {
          synced.delete(path);

          if (!hostChanged && base.type === "file") {
            pass.host.delete(path);
            await files.trash(base.id);
          }
        } else if (linuxChanged && !isCopyable(linux.text)) {
          // Left as it is on both sides: PortOS can't take what Linux has now.
          issues.push(`${path}: ${NOT_COPIED}`);
        } else if (hostChanged) {
          const text = await hostText(base.id);

          if (linuxChanged && linux.text !== text) {
            await keepBoth(pass, path, base.id, linux.text!);
          } else {
            await guest.writeFile(path, text);
            await remember(path, base.id, text);
          }
        } else if (linuxChanged) {
          await files.write(base.id, linux.text!, { expectedVersion: base.version });
          await remember(path, base.id, linux.text!);
        }
      });
    }
  };

  /** Things one side has and the last pass didn't. Parents first. */
  const addNew = async (pass: Pass, issues: string[]) => {
    for (const [path, entry] of pass.host) {
      if (synced.has(path)) {
        continue;
      }

      await attempt(path, issues, async () => {
        const linux = pass.guest.get(path);
        const text = entry.type === "file" ? await hostText(entry.id) : "";

        if (linux && linux.type !== entry.type) {
          throw new FsError("invalid", "A file and a folder have the same name.");
        }

        if (linux && entry.type === "file" && linux.text !== text) {
          if (!isCopyable(linux.text)) {
            throw new FsError("invalid", "Linux has a different file here that PortOS can't take.");
          }

          await keepBoth(pass, path, entry.id, linux.text);
          return;
        }

        if (!linux) {
          await (entry.type === "dir" ? guest.makeDirectory(path) : guest.writeFile(path, text));
        }

        await remember(path, entry.id, text);
      });
    }

    for (const [path, entry] of [...pass.guest].sort(([a], [b]) => depth(a) - depth(b))) {
      if (synced.has(path) || pass.host.has(path)) {
        continue;
      }

      if (entry.type === "file" && !isCopyable(entry.text)) {
        issues.push(`${path}: ${NOT_COPIED}`);
        continue;
      }

      await attempt(path, issues, () => createOnHost(pass.host, path, entry));
    }
  };

  const pass = async () => {
    const issues: string[] = [];
    const failed = new Set<string>();

    while (await moveOne(failed, issues));

    const state = await read();

    await reconcileKnown(state, issues);
    await addNew(state, issues);

    return issues;
  };

  return {
    /** Runs one pass, or joins the one that is running. Returns what couldn't be synced. */
    run() {
      running ??= pass().finally(() => {
        running = null;
      });

      return running;
    },
  };
}
