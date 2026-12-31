/** An app's own window: what it restores, what it protects and what it is asked to show. */
import { useCallback, useEffect, useRef } from "react";

import { addBackHandler } from "../model/back";
import { addImmersive } from "../model/immersive";
import { addCloseGuard, addWindowCleanup } from "../model/lifecycle";
import { useOSStore } from "../model/store/store";

export { addWindowCleanup };

const EMPTY_STATE: Record<string, unknown> = {};

/** What this window needs to restore itself after a reload, such as an open file id. */
export function useWindowState<T extends Record<string, unknown>>(windowId: string) {
  const state = useOSStore((store) => store.windowState[windowId] ?? EMPTY_STATE) as Partial<T>;
  const patch = useCallback(
    (next: Partial<T>) => useOSStore.getState().patchWindowState(windowId, next),
    [windowId],
  );

  return [state, patch] as const;
}

/**
 * Handles what another app asked this one to do (see `openAppWith`), once each.
 * Waits until `ready`, so a request isn't lost while the app is still loading its data.
 */
export function useAppRequest<T>(windowId: string, ready: boolean, handle: (request: T) => void) {
  const request = useOSStore((store) => store.windowState[windowId]?.request) as T | undefined;
  const handleRef = useRef(handle);

  useEffect(() => {
    handleRef.current = handle;
  });

  useEffect(() => {
    if (ready && request) {
      useOSStore.getState().patchWindowState(windowId, { request: undefined });
      handleRef.current(request);
    }
  }, [ready, request, windowId]);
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

/** While `active`, the phone's back gesture calls `onBack` instead of leaving the app. */
export function useBackHandler(windowId: string, active: boolean, onBack: () => void) {
  const backRef = useRef(onBack);

  useEffect(() => {
    backRef.current = onBack;
  });

  useEffect(
    () => (active ? addBackHandler(windowId, () => backRef.current()) : undefined),
    [windowId, active],
  );
}

/** While `active`, the phone shell hides its bars so the window has the whole screen. Give a way out. */
export function useImmersive(windowId: string, active: boolean) {
  useEffect(() => (active ? addImmersive(windowId) : undefined), [windowId, active]);
}

export const closeWindow = (windowId: string) => useOSStore.getState().closeWindow(windowId);
export const openNode = (nodeId: string) => useOSStore.getState().openNode(nodeId);
export const openApp = (appId: string) => useOSStore.getState().activateApp(appId);

/** Opens or focuses an app and hands it something to show. */
export async function openAppWith(appId: string, state: Record<string, unknown>) {
  const windowId = await openApp(appId);

  if (windowId) {
    useOSStore.getState().patchWindowState(windowId, state);
  }
}
