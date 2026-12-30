"use client";

import { useCallback, useRef, useEffect } from "react";

import type { FileSystemNode } from "@/entities/file-system";
import { useOSStore } from "@/processes";
import { cn } from "@/shared/lib";

import { describeNode, NodeIcon } from "../files-shared/files-shared";

type FilesGridProps = {
  nodes: FileSystemNode[];
  selectedNodeIds: Set<string>;
  renamingNodeId: string | null;
  renameValue: string;
  onSelect: (nodeId: string, additive: boolean) => void;
  onOpen: (nodeId: string) => void;
  onStartRename: (nodeId: string) => void;
  onCommitRename: () => void;
  onCancelRename: () => void;
  onSetRenameValue: (value: string) => void;
  onContextMenu: (x: number, y: number, nodeId: string | null) => void;
  onClearSelection: () => void;
  onItemPointerDown: (nodeId: string, event: React.PointerEvent) => void;
};

export function FilesGrid({
  nodes,
  selectedNodeIds,
  renamingNodeId,
  renameValue,
  onSelect,
  onOpen,
  onStartRename,
  onCommitRename,
  onCancelRename,
  onSetRenameValue,
  onContextMenu,
  onClearSelection,
  onItemPointerDown,
}: FilesGridProps) {
  const handleBgContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      onContextMenu(e.clientX, e.clientY, null);
    },
    [onContextMenu],
  );

  const handleBgClick = useCallback(() => {
    onClearSelection();
  }, [onClearSelection]);

  if (nodes.length === 0) {
    return (
      <div
        className="flex flex-1 items-center justify-center text-[13px] text-files-text-secondary"
        onContextMenu={handleBgContextMenu}
      >
        This folder is empty
      </div>
    );
  }

  return (
    <div
      className="flex-1 overflow-y-auto p-3"
      onClick={handleBgClick}
      onContextMenu={handleBgContextMenu}
    >
      <div className="grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] content-start gap-x-1 gap-y-4">
        {nodes.map((node) => (
          <GridItem
            key={node.id}
            node={node}
            isSelected={selectedNodeIds.has(node.id)}
            isRenaming={renamingNodeId === node.id}
            renameValue={renameValue}
            onSelect={onSelect}
            onOpen={onOpen}
            onSetRenameValue={onSetRenameValue}
            onCommitRename={onCommitRename}
            onCancelRename={onCancelRename}
            onContextMenu={onContextMenu}
            onItemPointerDown={onItemPointerDown}
          />
        ))}
      </div>
    </div>
  );
}

function GridItem({
  node,
  isSelected,
  isRenaming,
  renameValue,
  onSelect,
  onOpen,
  onSetRenameValue,
  onCommitRename,
  onCancelRename,
  onContextMenu,
  onItemPointerDown,
}: {
  node: FileSystemNode;
  isSelected: boolean;
  isRenaming: boolean;
  renameValue: string;
  onSelect: (nodeId: string, additive: boolean) => void;
  onOpen: (nodeId: string) => void;
  onSetRenameValue: (value: string) => void;
  onCommitRename: () => void;
  onCancelRename: () => void;
  onContextMenu: (x: number, y: number, nodeId: string | null) => void;
  onItemPointerDown: (nodeId: string, event: React.PointerEvent) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const childCount = useOSStore((state) => state.fsNodes.filter((entry) => entry.parentId === node.id).length);

  useEffect(() => {
    if (isRenaming && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isRenaming]);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onSelect(node.id, e.metaKey || e.ctrlKey);
    },
    [node.id, onSelect],
  );

  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onOpen(node.id);
    },
    [node.id, onOpen],
  );

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onContextMenu(e.clientX, e.clientY, node.id);
    },
    [node.id, onContextMenu],
  );

  const handleRenameKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        onCommitRename();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onCancelRename();
      }
    },
    [onCommitRename, onCancelRename],
  );

  return (
    <div
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onPointerDown={(event) => onItemPointerDown(node.id, event)}
      onContextMenu={handleContextMenu}
      className={cn(
        "flex cursor-default flex-col items-center gap-0.5 px-1",
      )}
    >
      <span className={cn("rounded-lg px-1.5 py-1", isSelected && "bg-files-hover")}>
        <NodeIcon node={node} size={56} />
      </span>

      {isRenaming ? (
        <input
          ref={inputRef}
          value={renameValue}
          onChange={(e) => onSetRenameValue(e.target.value)}
          onBlur={onCommitRename}
          onKeyDown={handleRenameKeyDown}
          className="w-full rounded border border-files-accent bg-mac-control px-1 py-0.5 text-center text-[11px] text-files-text outline-none"
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span
          className={cn(
            "line-clamp-2 max-w-full break-words rounded px-1.5 text-center text-[12px] leading-4",
            isSelected ? "bg-accent text-white" : "text-files-text",
          )}
          title={node.name}
        >
          {node.name}
        </span>
      )}
      <span className="text-[11px] leading-3 text-files-text-secondary">{describeNode(node, childCount)}</span>
    </div>
  );
}
