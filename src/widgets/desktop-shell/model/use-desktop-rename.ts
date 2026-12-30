"use client";

import { useEffect } from "react";

import { useOSStore } from "@/processes";

import type { DesktopItem } from "./desktop-context-menu/desktop-context-menu.types";
import { isInteractiveKeyboardTarget } from "./keyboard-target";

/** Inline renaming of desktop files and folders. */
export function useDesktopRename(items: DesktopItem[], isBooting: boolean) {
  const renameState = useOSStore((state) => state.desktopRenameState);
  const fsNodeMap = useOSStore((state) => state.fsNodeMap);
  const fsChildMap = useOSStore((state) => state.fsChildMap);

  const startRename = (itemId: string) => {
    const nodeId = itemId.replace(/^fs:/, "");
    const node = useOSStore.getState().fsNodeMap[nodeId];

    if (node) {
      useOSStore.getState().startDesktopRename(nodeId, node.name);
    }
  };

  // Enter renames the selected item, as in Finder.
  useEffect(() => {
    if (isBooting || renameState) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const { desktopSelections, fsNodeMap: nodes, startDesktopRename } = useOSStore.getState();

      if (
        event.key !== "Enter" ||
        desktopSelections.length !== 1 ||
        isInteractiveKeyboardTarget(event.target as HTMLElement | null)
      ) {
        return;
      }

      const node = nodes[desktopSelections[0].replace(/^fs:/, "")];

      if (node) {
        event.preventDefault();
        startDesktopRename(node.id, node.name);
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isBooting, renameState]);

  return {
    renameState,
    position: items.find((item) => item.node.id === renameState?.itemId)?.position ?? null,
    siblingNames: (fsChildMap["dir-desktop"] ?? [])
      .filter((id) => id !== renameState?.itemId)
      .map((id) => fsNodeMap[id]?.name ?? "")
      .filter(Boolean),
    startRename,
    commit: (newName: string) => {
      const state = useOSStore.getState();

      if (state.desktopRenameState) {
        void state.fsRenameNode(state.desktopRenameState.itemId, newName);
        state.cancelDesktopRename();
      }
    },
    cancel: () => useOSStore.getState().cancelDesktopRename(),
  };
}
