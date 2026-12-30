import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import { useOSStore } from "@/processes";
import { WindowErrorBoundary } from "@/shared/ui/window-error-boundary";

import { WORKSPACE_TRACK_TRANSITION } from "../../model/desktop-shell.constants";
import type { useDesktopShell } from "../../model/use-desktop-shell";
import { SplitViewDivider } from "../split-view-divider/split-view-divider";
import { SplitViewPicker } from "../split-view-picker/split-view-picker";
import { WindowSurface } from "../window-surface";

/** The horizontal strip of desktop spaces and the windows in each. */
export function WorkspaceTrack({ shell }: { shell: Omit<ReturnType<typeof useDesktopShell>, "containerRef"> }) {
  const { workspace, splitView } = shell;
  const shouldReduceMotion = useReducedMotion();
  const store = useOSStore.getState;
  const overlayZIndex = workspace.visibleWindows.at(-1)?.window.zIndex ?? 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-clip">
      <motion.div
        className="flex h-full"
        initial={false}
        animate={{ x: `-${workspace.currentWorkspaceIndex * 100}vw` }}
        transition={shouldReduceMotion ? { duration: 0 } : WORKSPACE_TRACK_TRANSITION}
        style={{ width: `${workspace.workspaceRenderItems.length * 100}vw` }}
      >
        {workspace.workspaceRenderItems.map(({ workspace: space, windows }) => {
          const isCurrent = space.id === workspace.currentWorkspaceId;

          return (
            <div key={space.id} className="relative h-full shrink-0 grow-0 basis-[100vw]">
              <AnimatePresence>
                {windows.map(({ window, app, AppComponent, isActive, isDragging, isResizing }) => (
                  <WindowSurface
                    key={window.id}
                    window={window}
                    unified={app.window.chrome === "unified"}
                    isActive={isActive}
                    isDragging={isDragging}
                    isResizing={isResizing}
                    onFocus={() => store().focusWindow(window.id)}
                    onClose={() => store().closeWindow(window.id)}
                    onMinimize={() => store().minimizeWindow(window.id)}
                    onToggleFullscreen={() => shell.toggleWindowFullscreen(window.id)}
                    onEnterSplitView={
                      isCurrent && space.kind === "fullscreen"
                        ? (side) => splitView.openPicker(window.id, side)
                        : undefined
                    }
                    onHeaderDoubleClick={() => shell.toggleWindowMaximize(window.id)}
                    onDragStart={(pointer) => shell.beginWindowDrag(window.id, pointer)}
                    onResizeStart={(direction, pointer) =>
                      shell.beginWindowResize(window.id, direction, pointer)
                    }
                  >
                    {AppComponent ? (
                      <WindowErrorBoundary
                        appName={app.name}
                        windowTitle={window.title}
                        onClose={() => store().closeWindow(window.id)}
                      >
                        <AppComponent processId={window.processId} windowId={window.id} />
                      </WindowErrorBoundary>
                    ) : (
                      <div className="flex h-full items-center justify-center text-mac-secondary">
                        Loading {app.name}…
                      </div>
                    )}
                  </WindowSurface>
                ))}
              </AnimatePresence>

              {isCurrent && workspace.currentSplitView ? (
                <SplitViewDivider
                  leftWidth={Math.round(globalThis.innerWidth * workspace.currentSplitView.ratio)}
                  zIndex={overlayZIndex + 8}
                  onPointerDown={splitView.beginResize}
                />
              ) : null}

              {isCurrent && splitView.picker ? (
                <div
                  className="pointer-events-auto absolute inset-y-0"
                  style={{
                    [splitView.picker.side]: 0,
                    width: "50%",
                    zIndex: overlayZIndex + 12,
                  }}
                >
                  <SplitViewPicker
                    apps={splitView.candidates}
                    side={splitView.picker.side}
                    onChooseApp={(appId) => void splitView.chooseApp(appId)}
                    onCancel={splitView.closePicker}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
