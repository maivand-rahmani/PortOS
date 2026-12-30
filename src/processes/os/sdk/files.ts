/** The filesystem: the service itself, the tree as React state, and app data. */
import { useOSStore } from "../model/store/store";

export { files, FsError, toFsError, DIR_IDS, type FsChange, type FileService } from "../model/files";
export { readJsonAtPath, writeJsonAtPath } from "../model/files/path-files";
export {
  getAncestors,
  getChildrenModel,
  getNodePath,
  getRootNodesModel,
} from "../model/file-system";
export { PERSISTED_FILE_PATHS } from "@/shared/lib/fs/fs-paths";

/** The file tree as React state. Change it through `files` or `useFileManager`. */
export function useFileTree() {
  const nodes = useOSStore((store) => store.fsNodes);
  const nodeMap = useOSStore((store) => store.fsNodeMap);
  const childMap = useOSStore((store) => store.fsChildMap);
  const ready = useOSStore((store) => store.fsHydrated);

  return { nodes, nodeMap, childMap, ready };
}

/** File management as a person does it: clipboard, search, Trash and dragging. */
export function useFileManager() {
  return {
    clipboard: useOSStore((store) => store.fsClipboard),
    searchResults: useOSStore((store) => store.fsSearchResults),
    createFile: useOSStore((store) => store.fsCreateFile),
    createDirectory: useOSStore((store) => store.fsCreateDirectory),
    readText: useOSStore((store) => store.fsReadContent),
    rename: useOSStore((store) => store.fsRenameNode),
    move: useOSStore((store) => store.fsMoveNode),
    remove: useOSStore((store) => store.fsDeleteNode),
    restore: useOSStore((store) => store.fsRestoreNode),
    emptyTrash: useOSStore((store) => store.fsEmptyTrash),
    search: useOSStore((store) => store.fsSearch),
    clearSearch: useOSStore((store) => store.fsClearSearch),
    cut: useOSStore((store) => store.fsCut),
    copy: useOSStore((store) => store.fsCopy),
    paste: useOSStore((store) => store.fsPaste),
    beginDrag: useOSStore((store) => store.beginFileDrag),
  };
}
