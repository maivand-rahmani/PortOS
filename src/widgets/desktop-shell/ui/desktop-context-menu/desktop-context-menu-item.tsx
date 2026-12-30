"use client";

import { useState } from "react";
import { cn } from "@/shared/lib";
import type {
  ContextMenuActionItem,
  ContextMenuSubmenuItem,
  ContextMenuItem,
} from "../../model/desktop-context-menu/desktop-context-menu.types";
import { DesktopContextMenuSeparator } from "./desktop-context-menu-separator";

type ContextMenuItemProps = {
  item: ContextMenuActionItem | ContextMenuSubmenuItem;
  onAction: (actionId: string) => void;
  depth?: number;
};

export function DesktopContextMenuItem({
  item,
  onAction,
  depth = 0,
}: ContextMenuItemProps) {
  if (item.kind === "action") {
    return (
      <button
        type="button"
        onClick={() => onAction(item.id)}
        disabled={item.disabled}
        className={cn(
          "flex h-[22px] w-full items-center gap-2 rounded px-2.5 text-left text-[13px] hover:bg-accent hover:text-white",
          item.disabled && "pointer-events-none opacity-40",
        )}
        style={{ paddingLeft: `${10 + depth * 12}px` }}
      >
        <span className="flex-1 text-left">{item.label}</span>
        {item.checked && (
          <span className="text-[12px] opacity-60">✓</span>
        )}
        {!item.checked && item.shortcut && (
          <span className="text-[11px] opacity-50">
            {item.shortcut}
          </span>
        )}
      </button>
    );
  }

  return <SubmenuItem item={item} onAction={onAction} depth={depth} />;
}

function SubmenuItem({
  item,
  onAction,
  depth,
}: {
  item: ContextMenuSubmenuItem;
  onAction: (actionId: string) => void;
  depth: number;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex h-[22px] w-full items-center gap-2 rounded px-2.5 text-left text-[13px] hover:bg-accent hover:text-white"
        style={{ paddingLeft: `${10 + depth * 12}px` }}
      >
        <span className="flex-1 text-left">{item.label}</span>
        <span
          className={cn(
            "text-[12px] opacity-50 transition-transform duration-150",
            isOpen && "rotate-90",
          )}
        >
          ›
        </span>
      </button>
      {isOpen && (
        <div>
          {item.children.map((child) => {
            if (child.kind === "separator") {
              return <DesktopContextMenuSeparator key={child.key} />;
            }
            return (
              <DesktopContextMenuItem
                key={child.id}
                item={child}
                onAction={onAction}
                depth={depth + 1}
              />
            );
          })}
        </div>
      )}
    </>
  );
}
