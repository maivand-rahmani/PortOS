"use client";

import { useCallback, useState } from "react";

import { useOSStore } from "@/processes";
import type { WorkspaceId } from "@/entities/workspace";

import type { DockAppState, WorkspaceRenderItem } from "./desktop-shell.types";
import { isInteractiveKeyboardTarget } from "./keyboard-target";
import { useAppSwitcher } from "./use-app-switcher";
import { useMissionControl } from "./use-mission-control";
import { useMissionControlKeys } from "./use-mission-control-keys";
import { useNotificationCenter } from "./use-notification-center";
import { useSystemShortcuts } from "./use-system-shortcuts";

type UseShellOverlaysParams = {
  isBooting: boolean;
  dockApps: DockAppState[];
  currentWorkspaceId: WorkspaceId;
  workspaces: WorkspaceRenderItem[];
  openApp: (appId: string) => void;
  closeTransientUi: () => void;
};

/** Spotlight, app switcher, Mission Control, notification center and their shortcuts. */
export function useShellOverlays({
  isBooting,
  dockApps,
  currentWorkspaceId,
  workspaces,
  openApp,
  closeTransientUi,
}: UseShellOverlaysParams) {
  const [isSpotlightOpen, setSpotlightOpen] = useState(false);
  const notificationCenter = useNotificationCenter();
  const switcher = useAppSwitcher({ bootReady: !isBooting, dockApps, onActivateApp: openApp });
  const missionControl = useMissionControl({
    currentWorkspaceId,
    workspaces,
    onCommitWorkspace: useOSStore((state) => state.switchWorkspace),
    onCommitWindow: useOSStore((state) => state.focusWindow),
  });
  const { switcherApps, cycleAppSwitcher } = switcher;

  const cycleSwitcher = useCallback(
    (direction: 1 | -1) => {
      if (switcherApps.length === 0) {
        useOSStore.getState().pushNotification({
          title: "No running apps",
          body: "Open an app from the Dock or Spotlight first.",
          level: "info",
        });
        return;
      }

      cycleAppSwitcher(direction);
    },
    [cycleAppSwitcher, switcherApps.length],
  );

  const toggleSpotlight = useCallback(() => setSpotlightOpen((value) => !value), []);

  const { runSystemShortcut } = useSystemShortcuts({
    isBooting,
    isSpotlightOpen,
    isNotificationCenterOpen: notificationCenter.isOpen,
    isAppSwitcherOpen: switcher.isOpen,
    isMissionControlOpen: missionControl.isOpen,
    isInteractiveKeyboardTarget,
    onBeforeSurfaceOpen: closeTransientUi,
    onToggleSpotlight: toggleSpotlight,
    onOpenMissionControl: missionControl.openMissionControl,
    onCycleAppSwitcher: cycleSwitcher,
  });

  useMissionControlKeys({
    isOpen: !isBooting && missionControl.isOpen,
    onMove: missionControl.moveHighlight,
    onConfirm: missionControl.confirmSelection,
    onClose: missionControl.closeMissionControl,
  });

  return {
    isSpotlightOpen,
    openSpotlight: () => {
      closeTransientUi();
      setSpotlightOpen(true);
    },
    closeSpotlight: () => setSpotlightOpen(false),
    notificationCenter,
    switcher,
    missionControl,
    runSystemShortcut,
  };
}
