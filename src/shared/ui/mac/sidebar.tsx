import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/shared/lib";

/** Source list on the left of a window. Its top strip holds the window buttons. */
export function Sidebar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <aside
      className={cn(
        "flex w-[200px] shrink-0 select-none flex-col border-r border-mac-separator bg-mac-sidebar",
        className,
      )}
    >
      <div data-window-drag className="h-[52px] shrink-0" />
      <div className="min-h-0 flex-1 overflow-auto px-2.5 pb-3">{children}</div>
    </aside>
  );
}

export function SidebarSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="mb-3">
      {title ? (
        <div className="px-2 pb-1 text-[11px] font-semibold text-mac-secondary">{title}</div>
      ) : null}
      <div className="flex flex-col gap-px">{children}</div>
    </div>
  );
}

type SidebarItemProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: ReactNode;
  selected?: boolean;
  detail?: ReactNode;
};

export function SidebarItem({ icon, selected, detail, children, className, ...props }: SidebarItemProps) {
  return (
    <button
      type="button"
      aria-current={selected || undefined}
      className={cn(
        "flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] text-mac-label hover:bg-mac-fill focus-visible:outline-2 focus-visible:outline-accent",
        selected && "bg-mac-fill font-medium",
        className,
      )}
      {...props}
    >
      {icon ? <span className="flex w-4 shrink-0 justify-center text-accent in-data-window-inactive:text-mac-secondary">{icon}</span> : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {detail !== undefined ? <span className="text-[11px] text-mac-secondary">{detail}</span> : null}
    </button>
  );
}
