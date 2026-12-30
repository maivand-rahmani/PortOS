import { AppWindow } from "lucide-react";

import type { AppConfig } from "@/entities/app";
import type { WindowInstance } from "@/entities/window";

type DockMinimizedButtonProps = {
  window: WindowInstance;
  app?: AppConfig;
  onRestore: () => void;
};

export function DockMinimizedButton({ window, app, onRestore }: DockMinimizedButtonProps) {
  const AppIcon = app?.icon ?? AppWindow;

  return (
    <button
      type="button"
      onClick={onRestore}
      aria-label={`Restore ${window.title}`}
      className="group relative h-[var(--dock-icon-size)] w-[var(--dock-icon-size)] shrink-0 rounded-xl focus-visible:outline-2 focus-visible:outline-white"
    >
      <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-mac-menu px-2.5 py-1 text-[13px] text-mac-label opacity-0 shadow-lg backdrop-blur-xl group-hover:opacity-100">
        {window.title}
      </span>
      <span className="flex h-full w-full items-center justify-center rounded-xl border border-white/40 bg-mac-window p-1">
        <AppIcon className="h-3/4 w-3/4" aria-hidden="true" />
      </span>
    </button>
  );
}
