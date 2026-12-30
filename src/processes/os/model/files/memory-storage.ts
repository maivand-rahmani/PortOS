import type { FileContent, FileSystemNode } from "../../../../entities/file-system";
import type { FsStorage, FsTransaction } from "./storage";

/** Storage for tests and for browsers without IndexedDB. */
export function createMemoryStorage(): FsStorage {
  let data = {
    nodes: new Map<string, FileSystemNode>(),
    contents: new Map<string, FileContent>(),
    meta: new Map<string, unknown>(),
  };
  let queue: Promise<unknown> = Promise.resolve();

  return {
    isPersistent: async () => false,
    run(mode, work) {
      const result = queue.then(async () => {
        const draft = {
          nodes: new Map(data.nodes),
          contents: new Map(data.contents),
          meta: new Map(data.meta),
        };
        const tx: FsTransaction = {
          nodes: async () => [...draft.nodes.values()],
          content: async (id) => draft.contents.get(id),
          putNode: async (node) => void draft.nodes.set(node.id, node),
          putContent: async (content) => void draft.contents.set(content.nodeId, content),
          remove: async (id) => {
            draft.nodes.delete(id);
            draft.contents.delete(id);
          },
          meta: async (key) => draft.meta.get(key),
          putMeta: async (key, value) => void draft.meta.set(key, value),
          clear: async () => {
            draft.nodes.clear();
            draft.contents.clear();
            draft.meta.clear();
          },
        };
        const value = await work(tx);

        if (mode === "readwrite") {
          data = draft;
        }

        return value;
      });

      queue = result.catch(() => {});

      return result;
    },
  };
}
