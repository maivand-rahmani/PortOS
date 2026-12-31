import { createElement } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";

import { useOSStore } from "@/processes";
import type { WindowInstance } from "@/entities/window";

const FLING = -90;

/** Cards of the open apps, most recent first. Tap to switch; swipe up or ✕ to close. */
export function AppSwitcher({ onClose }: { onClose: () => void }) {
  const windows = useOSStore((state) => state.windows);
  const appMap = useOSStore((state) => state.appMap);
  const windowState = useOSStore((state) => state.windowState);
  const fsNodeMap = useOSStore((state) => state.fsNodeMap);
  const store = useOSStore.getState;
  const recent = [...windows].sort((left, right) => right.zIndex - left.zIndex);

  const show = (windowId: string) => {
    if (store().windowRecord[windowId]?.isMinimized) {
      store().restoreWindow(windowId);
    }

    store().focusWindow(windowId);
    onClose();
  };

  const close = async (window: WindowInstance) => {
    await store().requestCloseWindow(window.id);

    // An app with unsaved work keeps its window and asks: show it.
    if (store().windowRecord[window.id]) {
      onClose();
    } else {
      store().showHome();
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Open apps"
      className="absolute inset-0 z-30 flex items-center overflow-x-auto bg-black/60 backdrop-blur-xl"
      onClick={onClose}
    >
      {recent.length === 0 ? <p className="m-auto text-white/80">No open apps</p> : null}
      <ul className="m-auto flex gap-4 px-8" onClick={(event) => event.stopPropagation()}>
        {recent.map((window) => {
          const app = appMap[window.appId];
          const fileId = windowState[window.id]?.fileId;
          const detail = typeof fileId === "string" ? fsNodeMap[fileId]?.name : undefined;

          return app ? (
            <motion.li
              key={window.id}
              layout
              drag="y"
              dragSnapToOrigin
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.8, bottom: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.y < FLING) {
                  void close(window);
                }
              }}
              className="relative w-[62vw] max-w-[260px] shrink-0"
            >
              <button
                type="button"
                onClick={() => show(window.id)}
                className="flex h-[46vh] min-h-[180px] w-full flex-col items-center justify-center gap-3 rounded-3xl bg-mac-window px-4 text-mac-label shadow-mac-active"
              >
                {createElement(app.icon, { className: "h-20 w-20", "aria-hidden": true })}
                <span className="max-w-full truncate text-[17px] font-semibold">{app.name}</span>
                {detail ? <span className="max-w-full truncate text-mac-secondary">{detail}</span> : null}
              </button>
              <button
                type="button"
                aria-label={`Close ${app.name}`}
                onClick={() => void close(window)}
                className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-mac-fill text-mac-label"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </motion.li>
          ) : null;
        })}
      </ul>
    </div>
  );
}
