"use client";

import { motion } from "framer-motion";
import { BatteryCharging, BatteryMedium, Search, Wifi, WifiOff } from "lucide-react";

import type { MenuBarMenu } from "../../model/menu-bar.types";
import { useBattery, useIsOnline, useMenuClock } from "../../model/use-status-items";
import { ControlCenter } from "./control-center";
import { MenuBarMenus } from "./menu-bar-menus";

type MenuBarProps = {
  menus: MenuBarMenu[];
  visible: boolean;
  unreadCount: number;
  onOpenSpotlight: () => void;
  onOpenSettings: () => void;
  onToggleNotifications: () => void;
};

export function MenuBar({
  menus,
  visible,
  unreadCount,
  onOpenSpotlight,
  onOpenSettings,
  onToggleNotifications,
}: MenuBarProps) {
  const isOnline = useIsOnline();
  const battery = useBattery();
  const clock = useMenuClock();
  const BatteryIcon = battery?.charging ? BatteryCharging : BatteryMedium;

  return (
    <motion.header
      initial={false}
      animate={visible ? { y: 0, opacity: 1 } : { y: -30, opacity: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="absolute inset-x-0 top-0 z-[600] flex h-7 select-none items-center justify-between bg-mac-menubar px-2 text-[13px] font-medium text-white backdrop-blur-2xl backdrop-saturate-150 [text-shadow:0_0_2px_rgba(0,0,0,0.25)]"
      onPointerDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <MenuBarMenus menus={menus} />

      <div className="flex h-full shrink-0 items-center">
        <span className="hidden items-center gap-3 px-2 md:flex">
          {battery ? (
            <span className="flex items-center gap-1" title={battery.charging ? "Charging" : "On battery"}>
              <span className="text-[12px]">{Math.round(battery.level * 100)}%</span>
              <BatteryIcon className="h-4 w-4" aria-hidden="true" />
            </span>
          ) : null}
          {isOnline ? (
            <Wifi className="h-3.5 w-3.5" aria-label="Online" />
          ) : (
            <WifiOff className="h-3.5 w-3.5" aria-label="Offline" />
          )}
        </span>
        <button
          type="button"
          aria-label="Spotlight search"
          onClick={onOpenSpotlight}
          className="flex h-full items-center rounded px-2 hover:bg-white/20"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <ControlCenter onOpenSettings={onOpenSettings} />
        <button
          type="button"
          aria-label="Open notification center"
          onClick={onToggleNotifications}
          className="flex h-full items-center gap-1.5 whitespace-pre rounded px-2 hover:bg-white/20"
        >
          {unreadCount > 0 ? <span className="h-1.5 w-1.5 rounded-full bg-accent" /> : null}
          {clock}
        </button>
      </div>
    </motion.header>
  );
}
