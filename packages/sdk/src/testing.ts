/** A stand-in for PortOS, so that an app's own tests can run without it. */
import { createElement, useState } from "react";

import type { Notification, PortosFiles, PortosHost, PortosUi } from "./types";

/** Plain elements in place of the system's controls. */
const plain = (tag: string) => {
  const Plain = (props: object) => createElement(tag, null, (props as { children?: never }).children);

  return Plain;
};

export function createTestHost(overrides: Partial<PortosHost> = {}) {
  const notifications: Notification[] = [];
  const unavailable = () => Promise.reject(new Error("Pass `files` to createTestHost to test file access."));
  const ui = new Proxy({} as PortosUi, { get: (_, name) => plain(String(name).endsWith("Button") ? "button" : "div") });
  const host: PortosHost = {
    files: new Proxy({} as PortosFiles, { get: () => unavailable }),
    useDevice: () => ({ isPhone: false, isTouch: false }),
    useWindowState: <T extends Record<string, unknown>>() => {
      const [state, setState] = useState<Partial<T>>({});

      return [state, (next: Partial<T>) => setState((current) => ({ ...current, ...next }))] as const;
    },
    useAppRequest: () => {},
    useIsActiveWindow: () => true,
    useUnsavedWork: () => {},
    useCloseGuard: () => {},
    useBackHandler: () => {},
    addWindowCleanup: () => {},
    closeWindow: () => {},
    openApp: async () => null,
    openAppWith: async () => {},
    openNode: async () => null,
    notify: (input) => void notifications.push(input),
    ui,
    ...overrides,
  };

  return { ...host, notifications };
}
