import type { CSSProperties } from "react";
import { GlassBackdrop } from "@/shared/ui/glass";
import { motion, useMotionValue, useReducedMotion } from "framer-motion";

import { cn } from "@/shared/lib";
import type { AppConfig } from "@/entities/app";
import type { WindowInstance, WindowPosition } from "@/entities/window";

import type { DockAppState } from "../../model/desktop-shell.types";
import { openFolderInFiles } from "@/shared/lib/os-actions/os-actions";

import { AppsIcon } from "../apps-launcher";
import { DownloadsIcon } from "./downloads-icon";
import { DockAppButton } from "../dock-app-button";
import { DockMinimizedButton } from "../dock-minimized-button";

type MacDockProps = {
  dockApps: DockAppState[];
  minimizedWindows: WindowInstance[];
  apps: AppConfig[];
  autohide?: boolean;
  onActivateApp: (appId: string) => void;
  onOpenMenu: (appId: string, anchor: WindowPosition) => void;
  onRestoreWindow: (windowId: string) => void;
  onToggleLauncher: () => void;
};

export function MacDock({
  dockApps,
  minimizedWindows,
  apps,
  autohide = false,
  onActivateApp,
  onOpenMenu,
  onRestoreWindow,
  onToggleLauncher,
}: MacDockProps) {
  const appMap = new Map(apps.map((app) => [app.id, app]));
  const shouldReduceMotion = useReducedMotion();
  const pointerX = useMotionValue(Infinity);
  // Icons shrink, as on a Mac, so that any number of apps fits the screen.
  const tileCount = dockApps.length + minimizedWindows.length + 2;
  const sizing = {
    "--dock-size": `min(var(--dock-icon-size), calc((100vw - 80px) / ${tileCount} - 6px))`,
  } as CSSProperties;

  return (
    <footer
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-1.5 z-[500] flex justify-center px-4 transition-transform duration-300",
        autohide && "translate-y-[calc(100%-0.25rem)] has-[:hover]:translate-y-0 has-[:focus-visible]:translate-y-0",
      )}
    >
      <motion.div
        onPointerMove={(event) => {
          if (!shouldReduceMotion) {
            pointerX.set(event.clientX);
          }
        }}
        onPointerLeave={() => pointerX.set(Infinity)}
        style={sizing}
        data-glass-host=""
        className="pointer-events-auto flex h-[calc(var(--dock-size)+16px)] items-end gap-1.5 rounded-[22px] border border-white/30 bg-mac-dock px-2 pb-2 shadow-[0_10px_40px_rgba(0,0,0,0.35)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/15 dark:bg-black/30"
      >
        <GlassBackdrop floating tint="dock" />
        <DockAppButton name="Apps" icon={AppsIcon} pointerX={pointerX} onActivate={onToggleLauncher} />

        {dockApps.map((item) => (
          <DockAppButton
            key={item.app.id}
            name={item.app.name}
            icon={item.app.icon}
            openCount={item.openCount}
            isRunning={item.isRunning}
            pointerX={pointerX}
            onActivate={() => onActivateApp(item.app.id)}
            onOpenMenu={(anchor) => onOpenMenu(item.app.id, anchor)}
          />
        ))}

        <div className="mx-1 h-[var(--dock-size)] w-px bg-white/35" />

        {minimizedWindows.map((window) => (
          <DockMinimizedButton
            key={window.id}
            window={window}
            app={appMap.get(window.appId)}
            onRestore={() => onRestoreWindow(window.id)}
          />
        ))}

        <DockAppButton
          name="Downloads"
          icon={DownloadsIcon}
          pointerX={pointerX}
          onActivate={() => void openFolderInFiles("dir-downloads")}
        />
      </motion.div>
    </footer>
  );
}
