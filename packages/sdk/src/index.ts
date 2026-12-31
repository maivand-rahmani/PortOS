/**
 * The PortOS app SDK. Everything an app may ask of the system, from any repository.
 */
import { createElement, type ComponentProps } from "react";

import { getHost } from "./host";
import type { Notification, PortosFiles, PortosHost, PortosUi, SegmentedProps } from "./types";

export * from "./types";
export { defineApp, isDefinedApp } from "./define-app";
export { connectHost } from "./host";

/** The shared filesystem. */
export const files: PortosFiles = new Proxy({} as PortosFiles, {
  get: (_, key) => getHost().files[key as keyof PortosFiles],
});

/** An app's saved data, as a JSON file. Null when there is none or it can't be read. */
export async function readJsonAtPath<T>(path: string): Promise<T | null> {
  const node = await files.resolve(path);

  if (node?.type !== "file") {
    return null;
  }

  try {
    return JSON.parse((await files.readText(node.id)).content) as T;
  } catch {
    return null;
  }
}

export async function writeJsonAtPath(path: string, value: unknown) {
  const slash = path.lastIndexOf("/");
  const folder = await files.ensureDirectory(path.slice(0, slash));

  return files.writeFileIn(folder.id, path.slice(slash + 1), JSON.stringify(value, null, 2));
}

export const useDevice = () => getHost().useDevice();

export const useWindowState = <T extends Record<string, unknown>>(windowId: string) =>
  getHost().useWindowState<T>(windowId);

export const useAppRequest = <T>(windowId: string, ready: boolean, handle: (request: T) => void) =>
  getHost().useAppRequest<T>(windowId, ready, handle);

export const useIsActiveWindow = (...args: Parameters<PortosHost["useIsActiveWindow"]>) => getHost().useIsActiveWindow(...args);
export const useUnsavedWork = (...args: Parameters<PortosHost["useUnsavedWork"]>) => getHost().useUnsavedWork(...args);
export const useCloseGuard = (...args: Parameters<PortosHost["useCloseGuard"]>) => getHost().useCloseGuard(...args);
export const useBackHandler = (...args: Parameters<PortosHost["useBackHandler"]>) => getHost().useBackHandler(...args);
export const addWindowCleanup = (...args: Parameters<PortosHost["addWindowCleanup"]>) => getHost().addWindowCleanup(...args);
export const closeWindow = (...args: Parameters<PortosHost["closeWindow"]>) => getHost().closeWindow(...args);
export const openApp = (...args: Parameters<PortosHost["openApp"]>) => getHost().openApp(...args);
export const openAppWith = (...args: Parameters<PortosHost["openAppWith"]>) => getHost().openAppWith(...args);
export const openNode = (...args: Parameters<PortosHost["openNode"]>) => getHost().openNode(...args);

export const notify = (input: Notification) => getHost().notify(input);

/** The address of this app's own server routes: see `@portos/sdk/server`. */
export const appUrl = (appId: string, path = "") => `/api/apps/${appId}/${path}`.replace(/\/$/, "");

// Interface parts are drawn by PortOS, so every app looks and behaves like the system.
export const Button = (props: ComponentProps<PortosUi["Button"]>) => createElement(getHost().ui.Button, props);
export const IconButton = (props: ComponentProps<PortosUi["IconButton"]>) => createElement(getHost().ui.IconButton, props);
export const SearchField = (props: ComponentProps<PortosUi["SearchField"]>) => createElement(getHost().ui.SearchField, props);
export const Switch = (props: ComponentProps<PortosUi["Switch"]>) => createElement(getHost().ui.Switch, props);
export const Slider = (props: ComponentProps<PortosUi["Slider"]>) => createElement(getHost().ui.Slider, props);
export const Toolbar = (props: ComponentProps<PortosUi["Toolbar"]>) => createElement(getHost().ui.Toolbar, props);
export const ToolbarTitle = (props: ComponentProps<PortosUi["ToolbarTitle"]>) => createElement(getHost().ui.ToolbarTitle, props);
export const ToolbarGroup = (props: ComponentProps<PortosUi["ToolbarGroup"]>) => createElement(getHost().ui.ToolbarGroup, props);
export const Sidebar = (props: ComponentProps<PortosUi["Sidebar"]>) => createElement(getHost().ui.Sidebar, props);
export const SidebarSection = (props: ComponentProps<PortosUi["SidebarSection"]>) => createElement(getHost().ui.SidebarSection, props);
export const SidebarItem = (props: ComponentProps<PortosUi["SidebarItem"]>) => createElement(getHost().ui.SidebarItem, props);
export const Group = (props: ComponentProps<PortosUi["Group"]>) => createElement(getHost().ui.Group, props);
export const Row = (props: ComponentProps<PortosUi["Row"]>) => createElement(getHost().ui.Row, props);
export const BackButton = (props: ComponentProps<PortosUi["BackButton"]>) => createElement(getHost().ui.BackButton, props);

export const Segmented = <T extends string>(props: SegmentedProps<T>) =>
  createElement(getHost().ui.Segmented, props as unknown as SegmentedProps);
