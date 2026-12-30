"use client";

/**
 * The public API for apps: files, windows, notifications and commands.
 * An app imports from here and from `shared/`, and never touches the store.
 */
import { useCallback, useEffect, useRef } from "react";

import { useOSStore } from "../model/store/store";
import { addCloseGuard, addWindowCleanup } from "../model/lifecycle";

export { files, FsError, toFsError, DIR_IDS, type FsChange } from "../model/files";
export { addWindowCleanup };
export { shell, completeLine, HOME, type ShellSession } from "../model/shell";
export type { AppCommand, CommandContext } from "@/entities/command";

const EMPTY_STATE: Record<string, unknown> = {};

/**
 * What this window needs to restore itself after a reload, such as an open file id.
 * Also how the system tells a running app to show something else.
 */
export function useWindowState<T extends Record<string, unknown>>(windowId: string) {
  const state = useOSStore((store) => store.windowState[windowId] ?? EMPTY_STATE) as Partial<T>;
  const patch = useCallback(
    (next: Partial<T>) => useOSStore.getState().patchWindowState(windowId, next),
    [windowId],
  );

  return [state, patch] as const;
}

export function useIsActiveWindow(windowId: string) {
  return useOSStore((store) => store.activeWindowId === windowId);
}

/** Warns before the browser tab closes while this window has unsaved work. */
export function useUnsavedWork(windowId: string, unsaved: boolean) {
  useEffect(() => {
    const store = useOSStore.getState();

    if (unsaved) {
      store.markWindowDirty(windowId);
    } else {
      store.clearWindowDirty(windowId);
    }
  }, [windowId, unsaved]);
}

/** Return false from `guard` to keep the window open. Force quit does not ask. */
export function useCloseGuard(windowId: string, guard: () => boolean | Promise<boolean>) {
  const guardRef = useRef(guard);

  useEffect(() => {
    guardRef.current = guard;
  });

  useEffect(() => addCloseGuard(windowId, () => guardRef.current()), [windowId]);
}

/** The file tree as React state. Change it through `files`. */
export function useFileTree() {
  const nodeMap = useOSStore((store) => store.fsNodeMap);
  const childMap = useOSStore((store) => store.fsChildMap);
  const ready = useOSStore((store) => store.fsHydrated);

  return { nodeMap, childMap, ready };
}

export function notify(input: {
  title: string;
  body?: string;
  level?: "info" | "success" | "warning" | "error";
  appId?: string;
}) {
  useOSStore.getState().pushNotification(input);
}

export const openNode = (nodeId: string) => useOSStore.getState().openNode(nodeId);
export const openApp = (appId: string) => useOSStore.getState().activateApp(appId);

/** Opens or focuses an app and hands it something to show. */
export async function openAppWith(appId: string, state: Record<string, unknown>) {
  const windowId = await openApp(appId);

  if (windowId) {
    useOSStore.getState().patchWindowState(windowId, state);
  }
}
export const closeWindow = (windowId: string) => useOSStore.getState().closeWindow(windowId);
