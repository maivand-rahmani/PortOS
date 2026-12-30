import { openDB, type DBSchema, type IDBPDatabase } from "idb";

import type { FileContent, FileSystemNode } from "../../../../entities/file-system";
import { createMemoryStorage } from "./memory-storage";
import type { FsStorage, FsTransaction } from "./storage";

// The name, version and stores are the ones PortOS has always used.
type PortosFsDb = DBSchema & {
  nodes: {
    key: string;
    value: FileSystemNode;
    indexes: { "by-parent": string; "by-type": string; "by-updated": string };
  };
  contents: { key: string; value: FileContent };
  metadata: { key: string; value: { key: string; value: unknown } };
};

function openDatabase(onClose: () => void) {
  return openDB<PortosFsDb>("portos-fs", 1, {
    upgrade(db) {
      const nodes = db.createObjectStore("nodes", { keyPath: "id" });

      nodes.createIndex("by-parent", "parentId");
      nodes.createIndex("by-type", "type");
      nodes.createIndex("by-updated", "updatedAt");
      db.createObjectStore("contents", { keyPath: "nodeId" });
      db.createObjectStore("metadata", { keyPath: "key" });
    },
    terminated: onClose,
  });
}

export function createIdbStorage(): FsStorage {
  let connection: Promise<IDBPDatabase<PortosFsDb> | null> | null = null;
  const fallback = createMemoryStorage();

  const connect = () => {
    // `openDB` throws at once where IndexedDB is missing, so it runs inside the chain.
    connection ??= Promise.resolve()
      .then(() =>
        openDatabase(() => {
          connection = null;
        }),
      )
      .catch((error: unknown) => {
        console.warn("IndexedDB unavailable, files will not survive a reload:", error);

        return null;
      });

    return connection;
  };

  return {
    isPersistent: async () => (await connect()) !== null,
    async run(mode, work) {
      const db = await connect();

      if (!db) {
        return fallback.run(mode, work);
      }

      const transaction = db.transaction(["nodes", "contents", "metadata"], mode);
      // Kept here so that an abort is never an unhandled rejection.
      const done = transaction.done;

      done.catch(() => {});

      const nodes = transaction.objectStore("nodes");
      const contents = transaction.objectStore("contents");
      const metadata = transaction.objectStore("metadata");
      // Only "readwrite" transactions reach the writing methods, which exist there.
      const tx: FsTransaction = {
        nodes: () => nodes.getAll(),
        content: (id) => contents.get(id),
        putNode: async (node) => void (await nodes.put!(node)),
        putContent: async (content) => void (await contents.put!(content)),
        remove: async (id) => {
          await nodes.delete!(id);
          await contents.delete!(id);
        },
        meta: async (key) => (await metadata.get(key))?.value,
        putMeta: async (key, value) => void (await metadata.put!({ key, value })),
        clear: async () => {
          await Promise.all([nodes.clear!(), contents.clear!(), metadata.clear!()]);
        },
      };

      try {
        const value = await work(tx);

        await done;

        return value;
      } catch (error) {
        try {
          transaction.abort();
        } catch {
          // Already finished or aborted.
        }

        // A failed commit reports the real reason (such as a full disk) on the transaction.
        throw transaction.error ?? error;
      }
    },
  };
}
