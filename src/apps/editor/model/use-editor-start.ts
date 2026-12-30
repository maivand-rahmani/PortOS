import { useCallback, useMemo } from "react";

import { isTextMime, type FileNode } from "@/entities/file-system";
import { getNodePath, useFileManager, useFileTree } from "@/processes/os/sdk";

const DOCUMENTS_DIR_ID = "dir-documents";
const RECENT_LIMIT = 5;

/** What the Editor offers before a file is open: a new document and recent files. */
export function useEditorStart(openFile: (nodeId: string) => unknown) {
  const { nodes: fsNodes, nodeMap: fsNodeMap } = useFileTree();
  const { createFile: fsCreateFile } = useFileManager();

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
