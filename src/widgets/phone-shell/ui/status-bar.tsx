import { BatteryCharging, BatteryMedium, Bell, WifiOff } from "lucide-react";

import { useBattery, useIsOnline, useMenuClock } from "@/widgets/desktop-shell";
import { cn } from "@/shared/lib";

type StatusBarProps = {
  overApp: boolean;
  unreadCount: number;
  onOpenNotifications: () => void;
};

export function StatusBar({ overApp, unreadCount, onOpenNotifications }: StatusBarProps) {
  const isOnline = useIsOnline();
  const battery = useBattery();
  const clock = useMenuClock();
  const BatteryIcon = battery?.charging ? BatteryCharging : BatteryMedium;

  return (
    <header
      className={cn(
        "relative z-20 shrink-0 pt-[env(safe-area-inset-top)]",
        overApp ? "bg-mac-content text-mac-label" : "text-white [text-shadow:0_0_3px_rgba(0,0,0,0.45)]",
      )}
    >
      <button
        type="button"
        aria-label="Open notification center"
        onClick={onOpenNotifications}
        className="flex h-8 w-full select-none items-center justify-between pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] text-[13px] font-semibold"
      >
        <span>{clock}</span>
        <span className="flex items-center gap-2">
          {unreadCount > 0 ? <span className="h-2 w-2 rounded-full bg-accent" /> : null}
          <Bell className="h-4 w-4" aria-hidden="true" />
          {isOnline ? null : <WifiOff className="h-4 w-4" aria-label="Offline" />}
          {battery ? <BatteryIcon className="h-5 w-5" aria-label={`Battery ${Math.round(battery.level * 100)}%`} /> : null}
        </span>
      </button>
    </header>
  );
}
