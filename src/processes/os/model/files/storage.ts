import type { FileContent, FileSystemNode } from "../../../../entities/file-system";

/** The reads and writes available inside one transaction. */
export type FsTransaction = {
  nodes: () => Promise<FileSystemNode[]>;
  content: (nodeId: string) => Promise<FileContent | undefined>;
  putNode: (node: FileSystemNode) => Promise<void>;
  putContent: (content: FileContent) => Promise<void>;
  /** Removes a node together with its content. */
  remove: (nodeId: string) => Promise<void>;
  meta: (key: string) => Promise<unknown>;
  putMeta: (key: string, value: unknown) => Promise<void>;
  clear: () => Promise<void>;
};

export type FsStorage = {
  /** False when the browser gives no durable storage and files last only until reload. */
  isPersistent: () => Promise<boolean>;
  /** Runs `work` atomically: all of its writes are kept, or none are. */
  run: <T>(mode: "readonly" | "readwrite", work: (tx: FsTransaction) => Promise<T>) => Promise<T>;
};
