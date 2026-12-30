"use client";

import { useState } from "react";
import { LayoutGrid } from "lucide-react";

import type { AppConfig } from "@/entities/app";
import { cn } from "@/shared/lib";
import { GlassBackdrop } from "@/shared/ui/glass";

import { categoryOf } from "./app-categories";
import { AppTile } from "./app-tile";

type AppsLauncherProps = {
  apps: AppConfig[];
  recentAppIds: string[];
  onOpenApp: (appId: string) => void;
  onClose: () => void;
};

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] content-start gap-1";

/** Every installed app: search, category chips, recent ones first, then A to Z. */
export function AppsLauncher({ apps, recentAppIds, onOpenApp, onClose }: AppsLauncherProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const needle = query.trim().toLowerCase();
  const categories = [...new Set(apps.map((app) => categoryOf(app.id)))].sort();
  const matches = apps
    .filter((app) => !category || categoryOf(app.id) === category)
    .filter((app) => `${app.name} ${app.description}`.toLowerCase().includes(needle))
    .sort((left, right) => left.name.localeCompare(right.name));
  const recent =
    needle || category
      ? []
      : recentAppIds.flatMap((id) => apps.find((app) => app.id === id) ?? []);

  const open = (appId: string) => {
    onClose();
    onOpenApp(appId);
  };

  return (
    <div
      className="fixed inset-0 z-[550] flex items-start justify-center px-4 pb-24 pt-[18vh]"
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
        className="flex h-[min(34rem,100%)] w-full max-w-[800px] flex-col rounded-[28px] border border-mac-separator bg-mac-menu px-5 pt-4 text-mac-label shadow-mac-active backdrop-blur-3xl backdrop-saturate-150"
      >
        <GlassBackdrop floating />
        <label className="flex items-center gap-3 border-b border-mac-separator px-1 pb-3">
          <LayoutGrid className="h-7 w-7 shrink-0 text-mac-secondary" aria-hidden="true" />
          <input
            autoFocus
            aria-label="Search apps"
            placeholder="Search Apps"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && matches[0]) {
                open(matches[0].id);
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-[24px] outline-none placeholder:text-mac-tertiary"
          />
        </label>
        <div className="flex shrink-0 gap-2.5 overflow-x-auto py-3">
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              onClick={() => setCategory(category === name ? null : name)}
              className={cn(
                "shrink-0 rounded-lg px-2.5 py-1 text-[13px]",
                category === name ? "bg-accent text-white" : "bg-mac-fill",
              )}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
          {recent.length > 0 ? (
            <section aria-label="Recently used" className={cn(GRID, "mb-2 border-b border-mac-separator pb-2")}>
              {recent.map((app) => (
                <AppTile key={app.id} app={app} onOpen={open} />
              ))}
            </section>
          ) : null}
          {matches.length === 0 ? (
            <p className="py-8 text-center text-mac-secondary">No apps found</p>
          ) : (
            <section aria-label="All apps" className={GRID}>
              {matches.map((app) => (
                <AppTile key={app.id} app={app} onOpen={open} />
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
