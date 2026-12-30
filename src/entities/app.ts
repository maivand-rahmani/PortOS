import type { ComponentType, SVGProps } from "react";

import type { AppCommand } from "./command";
import type { WindowSize } from "./window";

export type AppIcon = ComponentType<SVGProps<SVGSVGElement>>;

export type AppComponentProps = {
  processId: string;
  windowId: string;
};

export type AppWindowConfig = WindowSize & {
  minWidth?: number;
  minHeight?: number;
  launchMaximized?: boolean;
  /** "unified" removes the title bar; the app draws a toolbar marked `data-window-drag`. */
  chrome?: "titlebar" | "unified";
};

export type LoadedAppModule = {
  component: ComponentType<AppComponentProps>;
};

export type AppConfig = {
  id: string;
  name: string;
  description: string;
  icon: AppIcon;
  tint: string;
  window: AppWindowConfig;
  load: () => Promise<LoadedAppModule>;
  /** File extensions this app opens. "text/*" takes any other text file. */
  opens?: string[];
  /** The file manager: folders and files that no app opens are shown in it. */
  opensFolders?: boolean;
  /** Commands this app adds to the shell. */
  commands?: AppCommand[];
};

export type AppConfigMap = Record<string, AppConfig>;
export type LoadedAppMap = Record<string, LoadedAppModule["component"]>;
