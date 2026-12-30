"use client";

import { useState } from "react";
import { motion } from "framer-motion";

import type { AppConfig } from "@/entities/app";
import type { WindowInstance, WindowPosition } from "@/entities/window";
import type { DockAppState } from "../../model/desktop-shell.types";
import { AppsLauncher, useRecentApps } from "../apps-launcher";
import { MacDock } from "../mac-dock";

type DockShellProps = {
  isBooting: boolean;
  showDock: boolean;
  dockApps: DockAppState[];
  minimizedWindows: WindowInstance[];
  apps: AppConfig[];
  dockAutohide: boolean;
  isFullscreenWorkspace: boolean;
  shouldReduceMotion: boolean;
  onActivateApp: (appId: string) => void;
  onOpenMenu: (appId: string, anchor: WindowPosition) => void;
  onRestoreWindow: (windowId: string) => void;
};

export function DockShell({
  isBooting,
  showDock,
  dockApps,
  minimizedWindows,
  apps,
  dockAutohide,
  isFullscreenWorkspace,
  shouldReduceMotion,
  onActivateApp,
  onOpenMenu,
  onRestoreWindow,
}: DockShellProps) {
  const [isLauncherOpen, setLauncherOpen] = useState(false);
  const recentAppIds = useRecentApps();

  return (
    <>
      {isLauncherOpen && showDock && !isBooting ? (
        <AppsLauncher apps={apps} recentAppIds={recentAppIds} onOpenApp={onActivateApp} onClose={() => setLauncherOpen(false)} />
      ) : null}
      <motion.div
        initial={shouldReduceMotion ? false : { y: 80, opacity: 0 }}
        animate={
          isBooting
            ? { y: 80, opacity: 0 }
            : showDock
              ? { y: 0, opacity: 1 }
              : { y: 120, opacity: 0 }
        }
        transition={{ duration: 0.5, ease: "easeOut", delay: isBooting ? 0 : 0.15 }}
      >
        <MacDock
          dockApps={dockApps}
          minimizedWindows={minimizedWindows}
          apps={apps}
          autohide={!isFullscreenWorkspace && dockAutohide}
          onActivateApp={onActivateApp}
          onOpenMenu={onOpenMenu}
          onRestoreWindow={onRestoreWindow}
          onToggleLauncher={() => setLauncherOpen((open) => !open)}
        />
      </motion.div>
    </>
  );
}
