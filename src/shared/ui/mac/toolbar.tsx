import type { ReactNode } from "react";

import { cn } from "@/shared/lib";

type ToolbarProps = {
  children?: ReactNode;
  className?: string;
  /** Leaves room for the window buttons when there is no sidebar on the left. */
  inset?: boolean;
};

/** Unified window toolbar. The system moves the window when it is dragged. */
export function Toolbar({ children, className, inset = false }: ToolbarProps) {
  return (
    <div
      data-window-drag
      className={cn(
        "flex h-[52px] shrink-0 select-none items-center gap-2 bg-mac-content px-3",
        // In a narrow window the controls wrap onto a second line instead of being cut off.
        "@max-xl:h-auto @max-xl:min-h-[52px] @max-xl:flex-wrap @max-xl:py-1",
        // A phone has no window buttons to leave room for.
        inset && "pl-[84px] phone:pl-3",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ToolbarTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div data-window-drag className="min-w-0 flex-1 @max-xl:min-w-[40%]">
      <div className="pointer-events-none truncate text-[13px] font-semibold leading-tight text-mac-label">
        {title}
      </div>
      {subtitle ? (
        <div className="pointer-events-none truncate text-[11px] leading-tight text-mac-secondary">
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}

/** Glass capsule that holds related toolbar buttons. */
export function ToolbarGroup({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex shrink-0 items-center gap-0.5 rounded-full bg-mac-control p-0.5 shadow-control", className)}>
      {children}
    </div>
  );
}
