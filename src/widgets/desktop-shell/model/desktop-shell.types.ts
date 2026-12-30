import type { AppConfig } from "@/entities/app";
import type { WindowInstance, WindowPosition } from "@/entities/window";
import type { WorkspaceDefinition, WorkspaceId } from "@/entities/workspace";


export type DesktopIconPosition = WindowPosition;

export type DesktopIconMap = Record<string, DesktopIconPosition>;

export type DesktopIconDragState = {
  appId: string;
  offset: WindowPosition;
  /** Initial positions of all items being dragged (unprefixed keys), captured at drag start. */
  initialPositions: Record<string, WindowPosition>;
} | null;

export type WindowRenderItem = {
  window: WindowInstance;
  app: AppConfig;
  isActive: boolean;
  isDragging: boolean;
  isResizing: boolean;
};

export type SpacedWindowRenderItem = WindowRenderItem & {
  space: WorkspaceDefinition;
  spaceIndex: number;
};

export type WorkspaceRenderItem = {
  workspace: WorkspaceDefinition;
  windows: WindowRenderItem[];
  isActive: boolean;
};

export type SplitViewPickerState = {
  workspaceId: WorkspaceId;
  anchorWindowId: string;
  side: "left" | "right";
};

export type DockAppState = {
  app: AppConfig;
  windows: DockWindowItem[];
  visibleWindows: DockWindowItem[];
  minimizedWindows: DockWindowItem[];
  openCount: number;
  visibleCount: number;
  minimizedCount: number;
  isRunning: boolean;
  isFrontmost: boolean;
  activeWindowId: string | null;
};

export type DockWindowItem = {
  id: string;
  title: string;
  workspaceId: WorkspaceId;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
};

export type DockMenuAction =
  | {
      id: "open-app" | "new-window" | "quit-app" | "restore-all-windows";
      appId: string;
      label: string;
    }
  | {
      id: "focus-window" | "restore-window" | "minimize-window";
      appId: string;
      windowId: string;
      label: string;
    };

export type DockMenuEntry =
  | {
      kind: "action";
      action: DockMenuAction;
    }
  | {
      kind: "separator";
      key: string;
    };

export type DockMenuModel = {
  item: DockAppState;
  entries: DockMenuEntry[];
  position: WindowPosition;
};
