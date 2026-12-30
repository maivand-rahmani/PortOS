import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import { useOSStore } from "@/processes";

import { WORKSPACE_TRACK_TRANSITION } from "../../model/desktop-shell.constants";
import type { useDesktopShell } from "../../model/use-desktop-shell";
import { AppHost } from "../app-host/app-host";
import { SplitViewDivider } from "../split-view-divider/split-view-divider";
import { SplitViewPicker } from "../split-view-picker/split-view-picker";
import { WindowSurface } from "../window-surface";

/** The horizontal strip of desktop spaces and the windows in each. */
export function WorkspaceTrack({ shell }: { shell: Omit<ReturnType<typeof useDesktopShell>, "containerRef"> }) {
  const { workspace, splitView } = shell;
  const shouldReduceMotion = useReducedMotion();
  const store = useOSStore.getState;
  const overlayZIndex = workspace.visibleWindows.at(-1)?.window.zIndex ?? 0;
  const currentLeft = `${workspace.currentWorkspaceIndex * 100}vw`;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-clip">
      <motion.div
        className="relative h-full"
        initial={false}
        animate={{ x: `-${currentLeft}` }}
        transition={shouldReduceMotion ? { duration: 0 } : WORKSPACE_TRACK_TRANSITION}
        style={{ width: `${workspace.workspaceRenderItems.length * 100}vw` }}
      >
        <AnimatePresence>
          {workspace.allWindows.map(({ window, app, space, spaceIndex, isActive, isDragging, isResizing }) => (
            <div key={window.id} className="absolute inset-y-0 w-screen" style={{ left: `${spaceIndex * 100}vw` }}>
              <WindowSurface
                window={window}
                unified={app.window.chrome === "unified"}
                isActive={isActive}
                isDragging={isDragging}
                isResizing={isResizing}
                onFocus={() => store().focusWindow(window.id)}
                onClose={() => store().requestCloseWindow(window.id)}
                onMinimize={() => store().minimizeWindow(window.id)}
                onToggleFullscreen={() => shell.toggleWindowFullscreen(window.id)}
                onEnterSplitView={
                  space.id === workspace.currentWorkspaceId && space.kind === "fullscreen"
                    ? (side) => splitView.openPicker(window.id, side)
                    : undefined
                }
                onHeaderDoubleClick={() => shell.toggleWindowMaximize(window.id)}
                onDragStart={(pointer) => shell.beginWindowDrag(window.id, pointer)}
                onResizeStart={(direction, pointer) => shell.beginWindowResize(window.id, direction, pointer)}
              >
                <AppHost
                  appId={app.id}
                  appName={app.name}
                  processId={window.processId}
                  windowId={window.id}
                  title={window.title}
                />
              </WindowSurface>
            </div>
          ))}
        </AnimatePresence>

        <div className="absolute inset-y-0 w-screen" style={{ left: currentLeft }}>
          {workspace.currentSplitView ? (
            <SplitViewDivider
              leftWidth={Math.round(globalThis.innerWidth * workspace.currentSplitView.ratio)}
              zIndex={overlayZIndex + 8}
              onPointerDown={splitView.beginResize}
            />
          ) : null}

          {splitView.picker ? (
            <div
              className="pointer-events-auto absolute inset-y-0"
              style={{ [splitView.picker.side]: 0, width: "50%", zIndex: overlayZIndex + 12 }}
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
      </motion.div>
    </div>
  );
}
