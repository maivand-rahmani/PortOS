import { motion, useMotionValue, useReducedMotion } from "framer-motion";

import { cn } from "@/shared/lib";
import type { AppConfig } from "@/entities/app";
import type { WindowInstance, WindowPosition } from "@/entities/window";

import type { DockAppState } from "../../model/desktop-shell.types";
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
};

export function MacDock({
  dockApps,
  minimizedWindows,
  apps,
  autohide = false,
  onActivateApp,
  onOpenMenu,
  onRestoreWindow,
}: MacDockProps) {
  const appMap = new Map(apps.map((app) => [app.id, app]));
  const shouldReduceMotion = useReducedMotion();
  const pointerX = useMotionValue(Infinity);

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
        className="pointer-events-auto flex h-[calc(var(--dock-icon-size)+16px)] items-end gap-1.5 rounded-[22px] border border-white/30 bg-mac-dock px-2 pb-2 shadow-[0_10px_40px_rgba(0,0,0,0.35)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/15 dark:bg-black/30"
      >
        {dockApps.map((item) => (
          <DockAppButton
            key={item.app.id}
            item={item}
            pointerX={pointerX}
            onActivate={() => onActivateApp(item.app.id)}
            onOpenMenu={(anchor) => onOpenMenu(item.app.id, anchor)}
          />
        ))}

        {minimizedWindows.length > 0 ? <div className="mx-1 h-[var(--dock-icon-size)] w-px bg-white/35" /> : null}

        {minimizedWindows.map((window) => (
          <DockMinimizedButton
            key={window.id}
            window={window}
            app={appMap.get(window.appId)}
            onRestore={() => onRestoreWindow(window.id)}
          />
        ))}
      </motion.div>
    </footer>
  );
}
