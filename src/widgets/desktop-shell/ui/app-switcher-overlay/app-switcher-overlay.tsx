"use client";

import { AnimatePresence, motion } from "framer-motion";

import type { DockAppState } from "../../model/desktop-shell.types";

type AppSwitcherOverlayProps = {
  isOpen: boolean;
  apps: DockAppState[];
  selectedAppId: string | null;
  onPreview: (appId: string) => void;
  onActivate: () => void;
};

export function AppSwitcherOverlay({
  isOpen,
  apps,
  selectedAppId,
  onPreview,
  onActivate,
}: AppSwitcherOverlayProps) {
  return (
    <AnimatePresence>
      {isOpen && apps.length > 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-0 z-[9750] flex items-center justify-center"
        >
          <section
            aria-label="App switcher"
            className="pointer-events-auto flex max-w-[calc(100vw-2rem)] flex-wrap justify-center gap-2 rounded-[28px] border border-white/20 bg-black/45 px-4 pb-7 pt-4 shadow-[0_28px_100px_rgba(0,0,0,0.4)] backdrop-blur-3xl"
          >
                        {apps.map((item) => {
              const Icon = item.app.icon;
              const isSelected = item.app.id === selectedAppId;

              return (
                <button
                  key={item.app.id}
                  type="button"
                  aria-label={item.app.name}
                  aria-current={isSelected || undefined}
                  onMouseEnter={() => onPreview(item.app.id)}
                  onFocus={() => onPreview(item.app.id)}
                  onClick={onActivate}
                  className={`relative rounded-2xl p-2 ${isSelected ? "bg-white/20" : ""}`}
                >
                  <Icon className="h-20 w-20" aria-hidden="true" />
                  {isSelected ? (
                    <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap text-[13px] font-medium text-white">
                      {item.app.name}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
