import { createElement } from "react";

import type { AppConfig } from "@/entities/app";

export function AppTile({ app, onOpen }: { app: AppConfig; onOpen: (appId: string) => void }) {
  return (
    <button
      type="button"
      title={app.description}
      onClick={() => onOpen(app.id)}
      className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl p-2 hover:bg-mac-fill focus-visible:outline-2 focus-visible:outline-accent"
    >
      {createElement(app.icon, { className: "h-16 w-16", "aria-hidden": true })}
      <span className="max-w-full truncate text-[13px]">{app.name}</span>
    </button>
  );
}
