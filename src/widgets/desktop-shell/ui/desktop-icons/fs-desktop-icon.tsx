"use client";

import { memo, useRef } from "react";
import type { FileSystemNode } from "@/entities/file-system";
import type { WindowPosition } from "@/entities/window";
import { cn } from "@/shared/lib";
import { MacDocumentIcon, MacFolderIcon } from "@/shared/ui/mac";

const RENAME_CLICK_MIN = 300;
const RENAME_CLICK_MAX = 800;

type FsDesktopIconProps = {
  node: FileSystemNode;
  isSelected: boolean;
  isDropTarget: boolean;
  position: WindowPosition;
  compact?: boolean;
  onSelect: (event: React.MouseEvent) => void;
  onOpen: () => void;
  onDragStart: (pointer: WindowPosition) => void;
  onContextMenu?: (event: React.MouseEvent) => void;
  onRename?: () => void;
};

function FsDesktopIconComponent({
  node,
  isSelected,
  isDropTarget,
  position,
  compact = false,
  onSelect,
  onOpen,
  onDragStart,
  onContextMenu,
  onRename,
}: FsDesktopIconProps) {
  const isDir = node.type === "directory";
  const lastClickTimeRef = useRef(0);
  const wasSelectedRef = useRef(false);

  return (
    <button
      type="button"
      onDoubleClick={onOpen}
      onClick={(event) => {
        event.stopPropagation();

        const now = Date.now();
        const delta = now - lastClickTimeRef.current;

        if (wasSelectedRef.current && onRename && delta >= RENAME_CLICK_MIN && delta <= RENAME_CLICK_MAX) {
          lastClickTimeRef.current = 0;
          wasSelectedRef.current = false;
          onRename();
          return;
        }

        lastClickTimeRef.current = now;
        wasSelectedRef.current = isSelected;
        onSelect(event);
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        onDragStart({
          x: event.clientX,
          y: event.clientY,
        });
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        if (!isSelected) {
          onSelect(event);
        }
        onContextMenu?.(event);
      }}
      className={cn(
        "group pointer-events-auto absolute flex touch-none select-none flex-col items-center justify-start gap-1 text-center text-white focus-visible:outline-2 focus-visible:outline-white/80",
        compact ? "w-16" : "w-[5.5rem]",
      )}
      style={{ left: position.x, top: position.y }}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-lg p-1",
          (isSelected || isDropTarget) && "bg-black/25 ring-1 ring-white/25",
        )}
      >
        {isDir ? <FolderIcon compact={compact} /> : <FileIcon node={node} compact={compact} />}
      </span>
      <span
        className={cn(
          "max-w-full truncate rounded px-1.5 text-[12px] leading-4",
          isSelected ? "bg-accent" : "[text-shadow:0_1px_3px_rgba(0,0,0,0.7)]",
          compact && "text-[11px]",
        )}
      >
        {node.name}
      </span>
    </button>
  );
}

export const FsDesktopIcon = memo(FsDesktopIconComponent);

function FolderIcon({ compact = false }: { compact?: boolean }) {
  return <MacFolderIcon className={compact ? "h-9 w-11" : "h-[52px] w-16"} />;
}

function FileIcon({ node, compact = false }: { node: FileSystemNode; compact?: boolean }) {
  return (
    <MacDocumentIcon
      extension={node.type === "file" ? node.extension : ""}
      className={compact ? "h-9 w-7" : "h-[52px] w-10"}
    />
  );
}
