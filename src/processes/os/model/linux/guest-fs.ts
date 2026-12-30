/** The shared folder as it is inside the emulator's memory. */
import type { Guest, GuestEntry } from "./guest";
import { nameOf, parentOf } from "./paths";
import type { GuestDisk } from "./v86";

/** Larger files aren't read on every pass. Far above what is copied to PortOS. */
const MAX_BYTES = 16 * 1024 * 1024;
const FILE_TYPE = 0o170000;
const DIRECTORY = 0o040000;
const REGULAR = 0o100000;
/** Files editors keep for their own use. */
const SCRATCH = /(\.sw[a-z]|~)$/;
/** PortOS's own folder in the shared disk, for running commands. It is never synced. */
export const PRIVATE_FOLDER = ".portos";

export type GuestFs = Guest & {
  /** A file as text, whatever bytes it holds. Empty when there is none. */
  readOutput: (path: string) => Promise<string>;
  /** Removes a folder and the files directly in it. */
  discard: (path: string) => void;
};

export function createGuestFs(disk: GuestDisk): GuestFs {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

  const child = (folder: number, name: string) => disk.inodes[folder]?.direntries.get(name);

  const inodeOf = (path: string) =>
    path.split("/").filter(Boolean).reduce<number | undefined>(
      (folder, name) => (folder === undefined ? undefined : child(folder, name)),
      0,
    );

  const folderId = (path: string) => {
    let folder = 0;

    for (const name of path.split("/").filter(Boolean)) {
      folder = child(folder, name) ?? disk.CreateDirectory(name, folder);
    }

    return folder;
  };

  const readText = async (id: number) => {
    const { size } = disk.inodes[id];

    if (size > MAX_BYTES) {
      return null;
    }

    const bytes = size ? await disk.Read(id, 0, size) : new Uint8Array();

    if (!bytes) {
      return null;
    }

    try {
      return decoder.decode(bytes.subarray(0, size));
    } catch {
      return null;
    }
  };

  const walk = async (folder: number, prefix: string, found: Map<string, GuestEntry>) => {
    for (const [name, id] of disk.inodes[folder].direntries) {
      if (name === "." || name === ".." || SCRATCH.test(name) || prefix + name === PRIVATE_FOLDER) {
        continue;
      }

      const type = disk.inodes[id].mode & FILE_TYPE;

      if (type === DIRECTORY) {
        found.set(prefix + name, { type: "dir", ino: id, text: "" });
        await walk(id, `${prefix}${name}/`, found);
      } else if (type === REGULAR) {
        found.set(prefix + name, { type: "file", ino: id, text: await readText(id) });
      }
    }
  };

  return {
    inodeOf,

    async readOutput(path) {
      const id = inodeOf(path);
      const size = id === undefined ? 0 : disk.inodes[id].size;
      const bytes = size ? await disk.Read(id!, 0, size) : null;

      return bytes ? new TextDecoder().decode(bytes.subarray(0, size)) : "";
    },

    discard(path) {
      const id = inodeOf(path);

      if (id === undefined) {
        return;
      }

      for (const name of [...disk.inodes[id].direntries.keys()]) {
        if (name !== "." && name !== "..") {
          disk.Unlink(id, name);
        }
      }

      disk.Unlink(inodeOf(parentOf(path))!, nameOf(path));
    },

    async snapshot() {
      const found = new Map<string, GuestEntry>();

      await walk(0, "", found);

      return found;
    },

    async makeDirectory(path) {
      folderId(path);
    },

    async writeFile(path, text) {
      const folder = folderId(parentOf(path));
      const data = encoder.encode(text);
      const existing = child(folder, nameOf(path));

      if (existing === undefined) {
        await disk.CreateBinaryFile(nameOf(path), folder, data);
        return;
      }

      // Written in place, so a program that has the file open keeps the same file.
      await disk.ChangeSize(existing, data.length);

      if (data.length) {
        await disk.Write(existing, 0, data.length, data);
      }
    },

    async remove(path) {
      const folder = inodeOf(parentOf(path));

      if (folder !== undefined && child(folder, nameOf(path)) !== undefined) {
        disk.Unlink(folder, nameOf(path));
      }
    },

    async move(from, to) {
      const source = inodeOf(parentOf(from));

      if (source !== undefined) {
        await disk.Rename(source, nameOf(from), folderId(parentOf(to)), nameOf(to));
      }
    },
  };
}
