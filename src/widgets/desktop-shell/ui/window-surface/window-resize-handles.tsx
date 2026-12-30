import type { WindowPosition } from "@/entities/window";
import type { WindowResizeDirection } from "@/processes";
import { cn } from "@/shared/lib";

const HANDLES: Array<{ direction: WindowResizeDirection; className: string }> = [
  { direction: "n", className: "inset-x-3 top-0 h-1.5 cursor-ns-resize" },
  { direction: "s", className: "inset-x-3 bottom-0 h-1.5 cursor-ns-resize" },
  { direction: "e", className: "inset-y-3 right-0 w-1.5 cursor-ew-resize" },
  { direction: "w", className: "inset-y-3 left-0 w-1.5 cursor-ew-resize" },
  { direction: "ne", className: "right-0 top-0 h-3 w-3 cursor-nesw-resize" },
  { direction: "nw", className: "left-0 top-0 h-3 w-3 cursor-nwse-resize" },
  { direction: "se", className: "bottom-0 right-0 h-3 w-3 cursor-nwse-resize" },
  { direction: "sw", className: "bottom-0 left-0 h-3 w-3 cursor-nesw-resize" },
];

type WindowResizeHandlesProps = {
  onResizeStart: (direction: WindowResizeDirection, pointer: WindowPosition) => void;
};

export function WindowResizeHandles({ onResizeStart }: WindowResizeHandlesProps) {
  return HANDLES.map((handle) => (
    <div
      key={handle.direction}
      aria-hidden="true"
      data-resize-direction={handle.direction}
      className={cn("absolute z-30 touch-none", handle.className)}
      onPointerDown={(event) => {
        if (event.button === 0) {
          event.stopPropagation();
          // Stops the drag from selecting text in the window.
          event.preventDefault();
          onResizeStart(handle.direction, { x: event.clientX, y: event.clientY });
        }
      }}
    />
  ));
}
