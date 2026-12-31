"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  Clipboard,
  ClipboardPaste,
  Copy,
  FilePlus,
  FolderPlus,
  Pencil,
  Scissors,
  Trash2,
} from "lucide-react";

import { cn } from "@/shared/lib";

type FilesContextMenuProps = {
  x: number;
  y: number;
  nodeId: string | null;
  hasClipboard: boolean;
  canCreate: boolean;
  inTrash: boolean;
  onRestore: () => void;
  onEmptyTrash: () => void;
  onClose: () => void;
  onOpen: (nodeId: string) => void;
  onRename: (nodeId: string) => void;
  onDelete: () => void;
  onCut: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onCreateFile: () => void;
  onCreateFolder: () => void;
};

export function FilesContextMenu({
  x,
  y,
  nodeId,
  hasClipboard,
  canCreate,
  inTrash,
  onRestore,
  onEmptyTrash,
  onClose,
  onOpen,
  onRename,
  onDelete,
  onCut,
  onCopy,
  onPaste,
  onCreateFile,
  onCreateFolder,
}: FilesContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    // Not mousedown: a finger lifting after touch and hold sends one, and would close the menu.
    window.addEventListener("pointerdown", handleClick);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("pointerdown", handleClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const [position, setPosition] = useState({ top: y, left: x });

  // Kept on screen. A phone shows it as a sheet at the bottom instead.
  useLayoutEffect(() => {
    const menu = menuRef.current;

    if (menu) {
      setPosition({
        top: Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)),
        left: Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)),
      });
    }
  }, [x, y]);

  // Outside the window, so that neither its edges nor its animation move the menu.
  return createPortal(
    <div
      ref={menuRef}
      className="fixed z-[10000] min-w-[180px] rounded-lg border border-files-border bg-mac-menu p-1 text-files-text shadow-xl backdrop-blur-2xl phone:!inset-x-2 phone:!top-auto phone:!bottom-[max(0.5rem,env(safe-area-inset-bottom))] phone:rounded-2xl"
      style={position}
      onContextMenu={(event) => event.preventDefault()}
    >
      {nodeId ? (
        <>
          <MenuItem
            label="Open"
            onClick={() => {
              onOpen(nodeId);
              onClose();
            }}
          />

          <MenuItem
            label="Rename"
            icon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => {
              onRename(nodeId);
              onClose();
            }}
          />

          {inTrash && (
            <MenuItem
              label="Put Back"
              onClick={() => {
                onRestore();
                onClose();
              }}
            />
          )}

          <MenuSeparator />

          <MenuItem
            label="Cut"
            icon={<Scissors className="h-3.5 w-3.5" />}
            shortcut="Cmd+X"
            onClick={() => {
              onCut();
              onClose();
            }}
          />

          <MenuItem
            label="Copy"
            icon={<Copy className="h-3.5 w-3.5" />}
            shortcut="Cmd+C"
            onClick={() => {
              onCopy();
              onClose();
            }}
          />

          <MenuSeparator />

          <MenuItem
            label={inTrash ? "Delete Permanently" : "Move to Trash"}
            icon={<Trash2 className="h-3.5 w-3.5" />}
            destructive
            onClick={() => {
              onDelete();
              onClose();
            }}
          />
        </>
      ) : (
        <>
          {canCreate && (
            <>
              <MenuItem
                label="New File"
                icon={<FilePlus className="h-3.5 w-3.5" />}
                onClick={() => {
                  onCreateFile();
                  onClose();
                }}
              />

              <MenuItem
                label="New Folder"
                icon={<FolderPlus className="h-3.5 w-3.5" />}
                onClick={() => {
                  onCreateFolder();
                  onClose();
                }}
              />

              <MenuSeparator />
            </>
          )}

          {hasClipboard && (
            <MenuItem
              label="Paste"
              icon={<ClipboardPaste className="h-3.5 w-3.5" />}
              shortcut="Cmd+V"
              onClick={() => {
                onPaste();
                onClose();
              }}
            />
          )}

          {inTrash && (
            <MenuItem
              label="Empty Trash"
              icon={<Trash2 className="h-3.5 w-3.5" />}
              destructive
              onClick={() => {
                onEmptyTrash();
                onClose();
              }}
            />
          )}

          {!canCreate && !hasClipboard && !inTrash && (
            <div className="px-3 py-2 text-[12px] text-files-text-secondary">
              No actions available
            </div>
          )}
        </>
      )}
    </div>,
    document.body,
  );
}

function MenuItem({
  label,
  icon,
  shortcut,
  destructive,
  onClick,
}: {
  label: string;
  icon?: React.ReactNode;
  shortcut?: string;
  destructive?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px] transition-colors pointer-coarse:py-3 pointer-coarse:text-[16px]",
        destructive
          ? "text-red-600 hover:bg-red-50"
          : "text-files-text hover:bg-files-hover",
      )}
    >
      {icon && <span className="w-4 flex-shrink-0">{icon}</span>}
      <span className="flex-1">{label}</span>
      {shortcut && (
        <span className="text-[10px] text-files-text-secondary">
          {shortcut}
        </span>
      )}
    </button>
  );
}

function MenuSeparator() {
  return <div className="my-1 h-px bg-files-border" />;
}
