import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { motion } from "framer-motion";

import type { WindowInstance, WindowPosition } from "@/entities/window";
import type { WindowResizeDirection } from "@/processes";
import { cn } from "@/shared/lib";

import { WINDOW_SURFACE_TRANSITION } from "../../model/desktop-shell.constants";
import { useEmbeddedPages } from "../../model/use-embedded-pages";
import { WindowControls } from "./window-controls";
import { WindowResizeHandles } from "./window-resize-handles";

type WindowSurfaceProps = {
  window: WindowInstance;
  /** Unified windows have no title bar: the app's own toolbar is the drag area. */
  unified: boolean;
  isActive: boolean;
  isDragging: boolean;
  isResizing: boolean;
  children: React.ReactNode;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onToggleFullscreen: () => void;
  onEnterSplitView?: (side: "left" | "right") => void;
  onHeaderDoubleClick?: () => void;
  onDragStart: (pointer: WindowPosition) => void;
  onResizeStart: (direction: WindowResizeDirection, pointer: WindowPosition) => void;
};

const INTERACTIVE_SELECTOR = "button, input, textarea, select, a, label, [role='button']";

function isDragArea(target: EventTarget) {
  return (
    target instanceof Element &&
    Boolean(target.closest("[data-window-drag]")) &&
    !target.closest(INTERACTIVE_SELECTOR)
  );
}

export function WindowSurface({
  window,
  unified,
  isActive,
  isDragging,
  isResizing,
  children,
  onFocus,
  onClose,
  onMinimize,
  onToggleFullscreen,
  onEnterSplitView,
  onHeaderDoubleClick,
  onDragStart,
  onResizeStart,
}: WindowSurfaceProps) {
  const isFullscreen = window.isFullscreen;
  const showTitleBar = !unified || isFullscreen;
  const surfaceRef = useRef<HTMLElement | null>(null);

  useEmbeddedPages(surfaceRef, onFocus);

  const startDrag = (event: ReactPointerEvent) => {
    if (!isFullscreen && event.button === 0 && isDragArea(event.target)) {
      onDragStart({ x: event.clientX, y: event.clientY });
    }
  };

  const controls = (
    <WindowControls
      title={window.title}
      isActive={isActive}
      isFullscreen={isFullscreen}
      onClose={onClose}
      onMinimize={onMinimize}
      onToggleFullscreen={onToggleFullscreen}
    />
  );

  return (
    <motion.article
      ref={surfaceRef}
      layout={!window.isMaximized && !window.isFullscreen && !isDragging}
      initial={{ opacity: 0, scale: 0.96 }}
      // A minimized window is only hidden: the app inside keeps running.
      animate={
        window.isMinimized
          ? { opacity: 0, scale: 0.9, transitionEnd: { visibility: "hidden" } }
          : { opacity: 1, scale: 1, visibility: "visible" }
      }
      inert={window.isMinimized}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={WINDOW_SURFACE_TRANSITION}
      data-window-inactive={isActive ? undefined : ""}
      className={cn(
        "pointer-events-auto absolute flex flex-col overflow-hidden bg-mac-window text-mac-label",
        !isFullscreen && "rounded-mac-window",
        !isFullscreen &&
          (isActive ? "shadow-mac-active" : "shadow-mac-idle"),
      )}
      style={{
        left: window.position.x,
        top: window.position.y,
        width: window.size.width,
        height: window.size.height,
        zIndex: window.zIndex,
      }}
      onMouseDown={(event) => {
        onFocus();
        // Dragging a title bar must not take keyboard focus away from the app.
        if (isDragArea(event.target)) {
          event.preventDefault();
        }
      }}
      onPointerDown={(event) => {
        event.stopPropagation();
        startDrag(event);
      }}
      onDoubleClick={(event) => {
        event.stopPropagation();

        if (isDragArea(event.target)) {
          onHeaderDoubleClick?.();
        }
      }}
    >
      {!window.isMaximized && !isFullscreen ? <WindowResizeHandles onResizeStart={onResizeStart} /> : null}

      {showTitleBar ? (
        <header
          data-window-drag
          className="relative flex h-8 shrink-0 touch-none select-none items-center justify-center border-b border-mac-separator bg-linear-to-b from-mac-toolbar to-mac-toolbar-shade px-3"
        >
          <div className="absolute left-3">{controls}</div>
          <span className={cn("truncate px-20 text-[13px] font-semibold", !isActive && "text-mac-secondary")}>
            {window.title}
          </span>
          {isFullscreen && onEnterSplitView ? (
            <div className="absolute right-3 flex gap-1">
              {(["left", "right"] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => onEnterSplitView(side)}
                  className="rounded-md bg-mac-fill px-2 text-[11px] leading-5 hover:brightness-95"
                >
                  Tile {side === "left" ? "Left" : "Right"}
                </button>
              ))}
            </div>
          ) : null}
        </header>
      ) : (
        <div className="absolute left-4 top-5 z-20">{controls}</div>
      )}

      <div className="relative min-h-0 flex-1 overflow-hidden bg-mac-content">{children}</div>
      {!isFullscreen ? (
        // The bright inner edge of the glass window frame.
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 rounded-mac-window shadow-[inset_0_0.5px_0_0.5px_rgba(255,255,255,0.22)]"
        />
      ) : null}
    </motion.article>
  );
}
