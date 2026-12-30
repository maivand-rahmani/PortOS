import { useCallback, useMemo } from "react";

import { isTextMime, type FileNode } from "@/entities/file-system";
import { useOSStore } from "@/processes";
import { getNodePath } from "@/processes/os/model/file-system";

const DOCUMENTS_DIR_ID = "dir-documents";
const RECENT_LIMIT = 5;

/** What the Editor offers before a file is open: a new document and recent files. */
export function useEditorStart(openFile: (nodeId: string) => unknown) {
  const fsNodes = useOSStore((s) => s.fsNodes);
  const fsNodeMap = useOSStore((s) => s.fsNodeMap);
  const fsCreateFile = useOSStore((s) => s.fsCreateFile);

  const recentFiles = useMemo(
    () =>
      fsNodes
        .filter(
          (node): node is FileNode =>
            node.type === "file" &&
            !node.isHidden &&
            isTextMime(node.mimeType) &&
            !/^\/(System|Trash)\//.test(getNodePath(node.id, fsNodeMap)),
        )
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .slice(0, RECENT_LIMIT),
    [fsNodes, fsNodeMap],
  );

  const createDocument = useCallback(async () => {
    const node = await fsCreateFile(DOCUMENTS_DIR_ID, "untitled.md", "");

    if (node) {
      openFile(node.id);
    }
  }, [fsCreateFile, openFile]);

  return { recentFiles, createDocument };
}
