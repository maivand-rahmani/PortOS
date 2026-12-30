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
        "flex h-[52px] shrink-0 select-none items-center gap-2 border-b border-mac-separator bg-linear-to-b from-mac-toolbar to-mac-toolbar-shade px-3",
        inset && "pl-[84px]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ToolbarTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div data-window-drag className="min-w-0 flex-1">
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
