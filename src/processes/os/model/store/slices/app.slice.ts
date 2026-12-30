import type { StateCreator } from "zustand";
import type { OSStore } from "../store.types";
import type { AppConfig } from "@/entities/app";
import { isTextMime } from "@/entities/file-system";
import { isDefinedApp } from "../../../sdk/define-app";
import { createAppRegistryModel, indexAppConfigs, loadAppModule } from "../../app-registry";
import {
  createProcessManagerModel,
  startProcessModel,
  attachWindowToProcessModel,
  buildProcessRecord,
} from "../../process-manager";
import { openWindowModel } from "../../window-manager";
import { buildWindowRecord } from "../../window-manager/window-manager.helpers";
import {
  getWorkspaceById,
  isFullscreenWorkspace,
  workspaceManagerInitialState,
} from "../../workspace-manager";
import { DEFAULT_LAUNCH_BOUNDS } from "./helpers";

export type AppSlice = Pick<
  OSStore,
  | "apps"
  | "appMap"
  | "loadedApps"
  | "appLoadErrors"
  | "windowState"
  | "processes"
  | "processRecord"
  | "registerApps"
  | "loadAppComponent"
  | "patchWindowState"
  | "launchApp"
  | "activateApp"
  | "openNode"
  | "revealNode"
>;

/** The app that opens a file: by extension first, then any app that takes plain text. */
function findAppForFile(apps: AppConfig[], extension: string, mimeType: string) {
  return (
    apps.find((app) => app.opens?.includes(extension)) ??
    (isTextMime(mimeType) || !extension ? apps.find((app) => app.opens?.includes("text/*")) : undefined)
  );
}

export const createAppSlice: StateCreator<OSStore, [], [], AppSlice> = (set, get) => {
  const showWindow = (windowId: string) => {
    if (get().windowRecord[windowId]?.isMinimized) {
      get().restoreWindow(windowId);
    }

    get().focusWindow(windowId);
  };

  const topWindowOf = (appId: string) =>
    get()
      .windows.filter((window) => window.appId === appId)
      .sort((a, b) => Number(a.isMinimized) - Number(b.isMinimized) || b.zIndex - a.zIndex)[0];

  /** Folders open in the file manager: its window is reused and sent to the folder. */
  const openInFileManager = async (state: Record<string, unknown>) => {
    const app = get().apps.find((entry) => entry.opensFolders);

    if (!app) {
      return null;
    }

    const existing = topWindowOf(app.id);

    if (!existing) {
      return get().launchApp(app.id, undefined, state);
    }

    get().patchWindowState(existing.id, state);
    showWindow(existing.id);

    return existing.id;
  };

  return {
    ...createAppRegistryModel(),
    ...createProcessManagerModel(),
    appLoadErrors: {},
    windowState: {},

    registerApps: (apps) => {
      const stranger = apps.find((app) => !isDefinedApp(app));

      if (stranger) {
        throw new Error(`App "${stranger.id}" was not made with defineApp().`);
      }

      const appMap = indexAppConfigs(apps);

      if (Object.keys(appMap).length !== apps.length) {
        throw new Error("Two apps in the registry have the same id.");
      }

      set({ apps, appMap });
    },

    // A failed load is recorded for the app's windows to show; it never rejects.
    loadAppComponent: async (appId) => {
      const app = get().appMap[appId];

      if (!app) {
        return null;
      }

      const loaded = get().loadedApps[appId];

      if (loaded) {
        return loaded;
      }

      set((state) => {
        const appLoadErrors = { ...state.appLoadErrors };

        delete appLoadErrors[appId];

        return { appLoadErrors };
      });

      try {
        const { component } = await loadAppModule(app);

        set((state) => ({ loadedApps: { ...state.loadedApps, [appId]: component } }));

        return component;
      } catch (error) {
        console.error(`${app.name} failed to load:`, error);
        set((state) => ({
          appLoadErrors: {
            ...state.appLoadErrors,
            [appId]: error instanceof Error ? error.message : "Unknown error",
          },
        }));

        return null;
      }
    },

    patchWindowState: (windowId, patch) => {
      if (!get().windowRecord[windowId]) {
        return;
      }

      set((state) => ({
        windowState: {
          ...state.windowState,
          [windowId]: { ...state.windowState[windowId], ...patch },
        },
      }));
    },

    launchApp: async (appId, bounds, initialState) => {
      const app = get().appMap[appId];

      if (!app) {
        return null;
      }

      let resultWindowId: string | null = null;

      // The window opens at once and shows its own loading or failure state.
      set((state) => {
        const currentWorkspace = getWorkspaceById(state.workspaces, state.currentWorkspaceId);
        const activeWin = state.activeWindowId ? state.windowRecord[state.activeWindowId] : undefined;
        const launchWorkspaceId = isFullscreenWorkspace(currentWorkspace)
          ? activeWin?.fullscreenRestoreWorkspaceId ?? workspaceManagerInitialState.currentWorkspaceId
          : state.currentWorkspaceId;
        const processResult = startProcessModel(
          { processes: state.processes, processRecord: state.processRecord },
          app,
        );
        const windowResult = openWindowModel(
          {
            windows: state.windows,
            windowRecord: state.windowRecord,
            activeWindowId: state.activeWindowId,
            nextZIndex: state.nextZIndex,
            dragState: state.dragState,
            resizeState: state.resizeState,
          },
          {
            app,
            processId: processResult.process.id,
            instanceIndex: state.windows.length,
            bounds,
            workspaceId: launchWorkspaceId,
          },
        );
        const linkedProcesses = attachWindowToProcessModel(processResult.state, {
          processId: processResult.process.id,
          windowId: windowResult.window.id,
        });

        resultWindowId = windowResult.window.id;

        return {
          currentWorkspaceId: launchWorkspaceId,
          processes: linkedProcesses.processes,
          processRecord: buildProcessRecord(linkedProcesses.processes),
          windows: windowResult.state.windows,
          windowRecord: buildWindowRecord(windowResult.state.windows),
          activeWindowId: windowResult.state.activeWindowId,
          nextZIndex: windowResult.state.nextZIndex,
          dragState: windowResult.state.dragState,
          windowState: initialState
            ? { ...state.windowState, [windowResult.window.id]: initialState }
            : state.windowState,
        };
      });

      if (app.window.launchMaximized && resultWindowId) {
        get().toggleWindowMaximize(resultWindowId, bounds ?? DEFAULT_LAUNCH_BOUNDS);
      }

      await get().loadAppComponent(appId);

      return resultWindowId;
    },

    activateApp: async (appId, bounds) => {
      const existing = topWindowOf(appId);

      if (existing) {
        showWindow(existing.id);

        return existing.id;
      }

      return get().launchApp(appId, bounds);
    },

    openNode: async (nodeId) => {
      const node = get().fsNodeMap[nodeId];

      if (!node) {
        get().pushNotification({ title: "Files", body: "That file no longer exists.", level: "warning" });

        return null;
      }

      if (node.type === "directory") {
        return openInFileManager({ directoryId: node.id, selectedId: null, previewId: null });
      }

      const app = findAppForFile(get().apps, node.extension, node.mimeType);

      if (!app) {
        return openInFileManager({ directoryId: node.parentId, selectedId: node.id, previewId: node.id });
      }

      // One window per open document: show it, else use an empty window, else a new one.
      const windows = get().windows.filter((window) => window.appId === app.id);
      const target =
        windows.find((window) => get().windowState[window.id]?.fileId === node.id) ??
        windows.find((window) => !get().windowState[window.id]?.fileId);

      if (!target) {
        return get().launchApp(app.id, undefined, { fileId: node.id });
      }

      get().patchWindowState(target.id, { fileId: node.id });
      showWindow(target.id);

      return target.id;
    },

    revealNode: async (nodeId) => {
      const node = get().fsNodeMap[nodeId];

      return node
        ? openInFileManager({ directoryId: node.parentId, selectedId: node.id, previewId: null })
        : null;
    },
  };
};
