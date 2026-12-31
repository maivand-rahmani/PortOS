"use client";

/** Windows asking for the whole screen, so the shell puts its own bars away. Not saved: a reload brings them back. */
import { create } from "zustand";

const useImmersiveStore = create<{ windows: string[] }>(() => ({ windows: [] }));

export function addImmersive(windowId: string) {
  useImmersiveStore.setState(({ windows }) => ({ windows: [...windows, windowId] }));

  return () =>
    useImmersiveStore.setState(({ windows }) => ({ windows: windows.filter((id) => id !== windowId) }));
}

export const useIsImmersive = (windowId: string | null) =>
  useImmersiveStore((state) => windowId !== null && state.windows.includes(windowId));
