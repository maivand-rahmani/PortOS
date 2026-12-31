/** What "back" does inside each window, newest last. The phone's back gesture asks here first. */
const handlers = new Map<string, Array<() => void>>();

export function addBackHandler(windowId: string, handler: () => void) {
  const stack = handlers.get(windowId) ?? [];

  handlers.set(windowId, [...stack, handler]);

  return () => {
    handlers.set(
      windowId,
      (handlers.get(windowId) ?? []).filter((entry) => entry !== handler),
    );
  };
}

/** Returns false when the window has nothing to go back from. */
export function goBackInWindow(windowId: string) {
  const handler = handlers.get(windowId)?.at(-1);

  handler?.();

  return Boolean(handler);
}
