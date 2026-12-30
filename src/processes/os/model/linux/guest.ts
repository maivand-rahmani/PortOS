/** One thing in the Linux side of the shared folder. */
export type GuestEntry = {
  type: "file" | "dir";
  /** Stays the same when the file is renamed, so a rename is not seen as delete and create. */
  ino: number;
  /** A file's content. Null when it isn't text, or is too big to look at. */
  text: string | null;
};

/** The Linux side of the shared folder. Writing and moving create missing folders. Paths are relative, like "Documents/a.txt". */
export type Guest = {
  snapshot: () => Promise<Map<string, GuestEntry>>;
  inodeOf: (path: string) => number | undefined;
  makeDirectory: (path: string) => Promise<void>;
  writeFile: (path: string, text: string) => Promise<void>;
  /** Removes a file or an empty folder. */
  remove: (path: string) => Promise<void>;
  move: (from: string, to: string) => Promise<void>;
};

const MAX_COPIED = 2 * 1024 * 1024;

/** Whether text written in Linux can become a PortOS file. */
export const isCopyable = (text: string | null): text is string =>
  text !== null && text.length <= MAX_COPIED && !text.includes("\0");
