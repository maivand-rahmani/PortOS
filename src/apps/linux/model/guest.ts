/** One thing in the Linux side of the shared folder. */
export type GuestEntry = {
  type: "file" | "dir";
  /** Stays the same when the file is renamed, so a rename is not seen as delete and create. */
  ino: number;
  /** A file's content. Null when it can't be a PortOS file: not text, or too big. */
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
