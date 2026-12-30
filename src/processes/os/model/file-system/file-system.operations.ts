import type {
  FileSystemNode,
  FileSystemNodeMap,
  FileSystemChildMap,
} from "@/entities/file-system";

import type { FileSystemManagerState } from "./file-system.types";

/** Read models over the file tree. Changes go through the file service in `../files`. */

function rebuildIndexes(
  nodes: FileSystemNode[],
): Pick<FileSystemManagerState, "fsNodes" | "fsNodeMap" | "fsChildMap"> {
  return {
    fsNodes: nodes,
    fsNodeMap: buildNodeMap(nodes),
    fsChildMap: buildChildMap(nodes),
  };
}

export function buildNodeMap(nodes: FileSystemNode[]): FileSystemNodeMap {
  const map: FileSystemNodeMap = {};

  for (const node of nodes) {
    map[node.id] = node;
  }

  return map;
}

export function buildChildMap(nodes: FileSystemNode[]): FileSystemChildMap {
  const map: FileSystemChildMap = {};

  for (const node of nodes) {
    const parentId = node.parentId ?? "__root__";

    if (!map[parentId]) {
      map[parentId] = [];
    }

    map[parentId].push(node.id);
  }

  return map;
}

export function hydrateFileSystemModel(
  state: FileSystemManagerState,
  nodes: FileSystemNode[],
): FileSystemManagerState {
  return {
    ...state,
    ...rebuildIndexes(nodes),
    fsHydrated: true,
  };
}

export function setCutModel(
  state: FileSystemManagerState,
  nodeIds: string[],
): FileSystemManagerState {
  return {
    ...state,
    fsClipboard: { nodeIds, operation: "cut" },
  };
}

export function setCopyModel(
  state: FileSystemManagerState,
  nodeIds: string[],
): FileSystemManagerState {
  return {
    ...state,
    fsClipboard: { nodeIds, operation: "copy" },
  };
}

export function clearClipboardModel(
  state: FileSystemManagerState,
): FileSystemManagerState {
  return {
    ...state,
    fsClipboard: null,
  };
}

export function getChildrenModel(
  state: FileSystemManagerState,
  parentId: string,
): FileSystemNode[] {
  const childIds = state.fsChildMap[parentId] ?? [];

  return childIds
    .map((id) => state.fsNodeMap[id])
    .filter((n): n is FileSystemNode => n !== undefined);
}

export function getRootNodesModel(
  state: FileSystemManagerState,
): FileSystemNode[] {
  return state.fsNodes.filter((n) => n.parentId === null);
}
