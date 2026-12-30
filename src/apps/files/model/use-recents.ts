import { useMemo, useState } from "react";

import { getAncestors, useFileTree } from "@/processes/os/sdk";

const RECENTS_LIMIT = 48;

/**
 * The "Recents" view: the newest files from anywhere on the disk. It sits on top
 * of the root directory, so leaving the root also leaves Recents.
 */
export function useRecents(currentDirId: string | null) {
  const { nodes: fsNodes, nodeMap: fsNodeMap } = useFileTree();
  const [isRequested, setRequested] = useState(false);
  const recentNodes = useMemo(
    () =>
      fsNodes
        .filter(
          (node) =>
            node.type === "file" &&
            !node.isHidden &&
            // Settings files and trashed files don't belong in Recents.
            !getAncestors(node.id, fsNodeMap).some((parent) => parent.id === "dir-system" || parent.id === "dir-trash"),
        )
        .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        .slice(0, RECENTS_LIMIT),
    [fsNodes, fsNodeMap],
  );

  return {
    isRecents: isRequested && currentDirId === null,
    recentNodes,
    setRecents: setRequested,
  };
}
