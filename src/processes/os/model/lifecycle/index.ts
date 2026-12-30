/**
 * What a running app has registered against its window. Close and force quit share the
 * cleanups. Only close asks the guards first.
 */
type CloseGuard = () => boolean | Promise<boolean>;
type Cleanup = () => void;

const guards = new Map<string, Set<CloseGuard>>();
const cleanups = new Map<string, Set<Cleanup>>();

function register<T>(map: Map<string, Set<T>>, windowId: string, entry: T) {
  const set = map.get(windowId) ?? new Set<T>();

  set.add(entry);
  map.set(windowId, set);

  return () => {
    set.delete(entry);
  };
}

/** `guard` returns false to keep the window open, for example when a save failed. */
export const addCloseGuard = (windowId: string, guard: CloseGuard) => register(guards, windowId, guard);

export const addWindowCleanup = (windowId: string, cleanup: Cleanup) =>
  register(cleanups, windowId, cleanup);

export async function confirmWindowClose(windowId: string): Promise<boolean> {
  for (const guard of guards.get(windowId) ?? []) {
    try {
      if (!(await guard())) {
        return false;
      }
    } catch (error) {
      console.error("A close guard failed:", error);

      return false;
    }
  }

  return true;
}

export function disposeWindow(windowId: string) {
  const pending = [...(cleanups.get(windowId) ?? [])];

  guards.delete(windowId);
  cleanups.delete(windowId);

  for (const cleanup of pending) {
    try {
      cleanup();
    } catch (error) {
      console.error("A window cleanup failed:", error);
    }
  }
}
