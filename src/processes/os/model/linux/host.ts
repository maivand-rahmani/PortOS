import { DIR_IDS, type FileService } from "../files";

/** One PortOS file or folder that Linux can see. */
export type HostEntry = { type: "file" | "dir"; id: string; version: number };

const HIDDEN_FROM_LINUX: ReadonlySet<string> = new Set([DIR_IDS.trash, DIR_IDS.system]);

/** Every file and folder outside the Trash and System, dot files too, parents before their children. */
export async function readHostTree(files: FileService) {
  const tree = new Map<string, HostEntry>();

  const walk = async (parentId: string | null, prefix: string): Promise<void> => {
    for (const node of await files.list(parentId)) {
      if (HIDDEN_FROM_LINUX.has(node.id)) {
        continue;
      }

      const path = prefix + node.name;

      if (node.type === "directory") {
        tree.set(path, { type: "dir", id: node.id, version: 0 });
        await walk(node.id, `${path}/`);
      } else if (!node.binary) {
        // Linux only takes text.
        tree.set(path, { type: "file", id: node.id, version: node.version });
      }
    }
  };

  await walk(null, "");

  return tree;
}
