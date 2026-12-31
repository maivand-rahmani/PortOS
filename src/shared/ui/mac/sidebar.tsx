import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/shared/lib";

/** Source list on the left of a window. Its top strip holds the window buttons. */
type SidebarProps = {
  children: ReactNode;
  className?: string;
  /** In a narrow window, turns into a row of chips above the content. */
  strip?: boolean;
};

export function Sidebar({ children, className, strip = false }: SidebarProps) {
  return (
    <aside
      data-strip={strip || undefined}
      className={cn(
        "flex w-[200px] shrink-0 select-none flex-col border-r border-mac-separator bg-mac-sidebar",
        // Narrow windows: the sidebar is the whole screen or a strip, as the app lays it out.
        "@max-xl:border-r-0",
        strip && "@max-xl:!w-full @max-xl:flex-row @max-xl:border-b",
        className,
      )}
    >
      <div
        data-window-drag
        // As a strip, it keeps clear of the window buttons, which a phone doesn't have.
        className={cn("h-[52px] shrink-0 phone:h-2", strip && "@max-xl:w-[76px] phone:@max-xl:hidden")}
      />
      <div
        className={cn(
          "min-h-0 flex-1 overflow-auto px-2.5 pb-3",
          strip && "@max-xl:flex @max-xl:gap-1 @max-xl:overflow-x-auto @max-xl:py-1.5",
        )}
      >
        {children}
      </div>
    </aside>
  );
}

export function SidebarSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="mb-3 @max-xl:in-data-strip:contents">
      {title ? (
        <div className="px-2 pb-1 text-[11px] font-semibold text-mac-secondary @max-xl:in-data-strip:hidden">{title}</div>
      ) : null}
      <div className="flex flex-col gap-px @max-xl:in-data-strip:contents">{children}</div>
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
        "flex h-7 w-full items-center gap-2 rounded-md px-2 text-left @max-xl:in-data-strip:w-auto @max-xl:in-data-strip:shrink-0 @max-xl:in-data-strip:whitespace-nowrap @max-xl:in-data-strip:rounded-full text-[13px] pointer-coarse:h-11 pointer-coarse:text-[15px] text-mac-label hover:bg-mac-fill focus-visible:outline-2 focus-visible:outline-accent",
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
