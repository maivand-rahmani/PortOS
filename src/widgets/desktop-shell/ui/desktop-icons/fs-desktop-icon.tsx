"use client";

import { memo, useRef } from "react";
import type { FileSystemNode } from "@/entities/file-system";
import type { WindowPosition } from "@/entities/window";
import { cn } from "@/shared/lib";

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
  return (
    <svg viewBox="0 0 64 52" className={compact ? "h-9 w-11" : "h-[52px] w-16"} aria-hidden="true">
      <path d="M3 9a5 5 0 0 1 5-5h14c2 0 3 .6 4.4 2l2.6 2.6h27a5 5 0 0 1 5 5V20H3z" fill="#3f9fe0" />
      <rect x="3" y="14" width="58" height="35" rx="5" fill="#6cc4f7" />
      <rect x="3" y="14" width="58" height="1.4" rx=".7" fill="#fff" opacity=".45" />
    </svg>
  );
}

function FileIcon({ node, compact = false }: { node: FileSystemNode; compact?: boolean }) {
  const ext = node.type === "file" ? node.extension.toUpperCase() : "";

  return (
    <svg viewBox="0 0 44 56" className={compact ? "h-9 w-7" : "h-[52px] w-10"} aria-hidden="true">
      <path d="M4 5a3 3 0 0 1 3-3h21l12 12v37a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#fff" />
      <path d="M28 2v9a3 3 0 0 0 3 3h9z" fill="#d4d7dd" />
      <path d="M10 22h24M10 28h24M10 34h18" stroke="#c3c7ce" strokeWidth="2" />
      {ext ? (
        <text x="22" y="47" textAnchor="middle" fill="#6b7280" fontSize="9" fontWeight="700">
          {ext}
        </text>
      ) : null}
    </svg>
  );
}
