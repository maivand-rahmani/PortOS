"use client";

import { useCallback, useEffect } from "react";

import { useOSStore, type FileDropTarget } from "@/processes";

import type { WindowRenderItem } from "./desktop-shell.types";

/** Dragging a file from one window and dropping it on Editor or Files. */
export function useFileDrop(visibleWindows: WindowRenderItem[]) {
  const fileDragNodeId = useOSStore((state) => state.fileDragState?.nodeId ?? null);
  const fileDropTarget = useOSStore((state) => state.fileDropTarget);
  const setFileDropTarget = useOSStore((state) => state.setFileDropTarget);

  const handleDrop = useCallback(
    (target: FileDropTarget) => {
      const store = useOSStore.getState();
      const node = fileDragNodeId ? store.fsNodeMap[fileDragNodeId] : null;

      if (!node || node.type !== "file") {
        return;
      }

      store.focusWindow(target.windowId);

      if (target.appId === "editor") {
        store.patchWindowState(target.windowId, { fileId: node.id });
      } else {
        store.patchWindowState(target.windowId, {
          directoryId: node.parentId,
          selectedId: node.id,
          previewId: null,
        });
      }
    },
    [fileDragNodeId],
  );

  useEffect(() => {
    if (!fileDragNodeId) {
      return undefined;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const hovered = [...visibleWindows]
        .reverse()
        .find(
          ({ window }) =>
            event.clientX >= window.position.x &&
            event.clientX <= window.position.x + window.size.width &&
            event.clientY >= window.position.y &&
            event.clientY <= window.position.y + window.size.height,
        );
      const appId = hovered?.window.appId;

      setFileDropTarget(
        hovered && (appId === "editor" || appId === "files")
          ? { appId, windowId: hovered.window.id }
          : null,
      );
    };
    const handlePointerUp = () => {
      if (fileDropTarget) {
        handleDrop(fileDropTarget);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { capture: true });
    window.addEventListener("pointerup", handlePointerUp, { capture: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove, { capture: true });
      window.removeEventListener("pointerup", handlePointerUp, { capture: true });
    };
  }, [fileDragNodeId, fileDropTarget, handleDrop, setFileDropTarget, visibleWindows]);

  return { fileDragNodeId, fileDropTarget };
}
