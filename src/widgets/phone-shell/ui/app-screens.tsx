import { motion, useReducedMotion } from "framer-motion";

import { useOSStore } from "@/processes";
import { cn } from "@/shared/lib";
import { AppHost } from "@/widgets/desktop-shell";

/** Every open window, full screen. Only one shows; the rest stay mounted and keep running. */
export function AppScreens({ visibleId, immersive }: { visibleId: string | null; immersive: boolean }) {
  const windows = useOSStore((state) => state.windows);
  const appMap = useOSStore((state) => state.appMap);
  const shouldReduceMotion = useReducedMotion();

  return (
    <>
      {windows.map((window) => {
        const app = appMap[window.appId];
        const visible = window.id === visibleId;

        return app ? (
          <motion.article
            key={window.id}
            aria-label={window.title}
            inert={!visible}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={
              visible
                ? { opacity: 1, scale: 1, visibility: "visible" }
                : { opacity: 0, scale: 0.92, transitionEnd: { visibility: "hidden" } }
            }
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: "easeOut" }}
            className={cn(
              "absolute inset-0 z-10 overflow-hidden bg-mac-content text-mac-label",
              // An immersive app runs edge to edge and keeps its own controls clear of the notch.
              !(visible && immersive) && "pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]",
              !visible && "pointer-events-none",
            )}
          >
            <AppHost
              appId={app.id}
              appName={app.name}
              processId={window.processId}
              windowId={window.id}
              title={window.title}
            />
          </motion.article>
        ) : null;
      })}
    </>
  );
}
