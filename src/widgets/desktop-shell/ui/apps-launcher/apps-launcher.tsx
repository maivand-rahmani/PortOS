"use client";

import { GlassBackdrop } from "@/shared/ui/glass";
import { createElement, useState } from "react";

import type { AppConfig } from "@/entities/app";
import { SearchField } from "@/shared/ui/mac";

type AppsLauncherProps = {
  apps: AppConfig[];
  onOpenApp: (appId: string) => void;
  onClose: () => void;
};

/** Every installed app in a searchable, scrolling grid, however many there are. */
export function AppsLauncher({ apps, onOpenApp, onClose }: AppsLauncherProps) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const matches = apps
    .filter((app) => `${app.name} ${app.description}`.toLowerCase().includes(needle))
    .sort((left, right) => left.name.localeCompare(right.name));

  const open = (appId: string) => {
    onClose();
    onOpenApp(appId);
  };

  return (
    <div
      className="fixed inset-0 z-[550] flex items-end justify-center px-4 pb-28"
      onPointerDown={(event) => {
        event.stopPropagation();

        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();

        if (event.key === "Escape") {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-label="Apps"
        data-glass-host=""
        className="flex max-h-[min(34rem,100%)] w-full max-w-[640px] flex-col gap-3 rounded-[24px] border border-mac-separator bg-mac-menu p-4 text-mac-label shadow-mac-active backdrop-blur-3xl backdrop-saturate-150"
      >
        <GlassBackdrop floating />
        <SearchField
          autoFocus
          placeholder="Search Apps"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && matches[0]) {
              open(matches[0].id);
            }
          }}
        />
        {matches.length === 0 ? (
          <p className="py-8 text-center text-mac-secondary">No apps found</p>
        ) : (
          <div className="grid min-h-0 grid-cols-[repeat(auto-fill,minmax(96px,1fr))] content-start gap-1 overflow-y-auto">
            {matches.map((app) => (
              <button
                key={app.id}
                type="button"
                title={app.description}
                onClick={() => open(app.id)}
                className="flex flex-col items-center gap-1 rounded-xl p-2 hover:bg-mac-fill focus-visible:outline-2 focus-visible:outline-accent"
              >
                {createElement(app.icon, { className: "h-16 w-16", "aria-hidden": true })}
                <span className="max-w-full truncate text-[12px]">{app.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
