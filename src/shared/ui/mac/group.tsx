import type { ReactNode } from "react";

import { cn } from "@/shared/lib";

/** Inset grouped list, as in System Settings. */
export function Group({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("mb-4", className)}>
      {title ? <h3 className="mb-1.5 px-1 text-[13px] font-semibold">{title}</h3> : null}
      <div className="divide-y divide-mac-separator rounded-xl border border-mac-separator bg-mac-fill">
        {children}
      </div>
    </section>
  );
}

export function Row({ label, detail, children }: { label: ReactNode; detail?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2">
      <div className="min-w-0">
        <div>{label}</div>
        {detail ? <div className="text-[11px] text-mac-secondary">{detail}</div> : null}
      </div>
      <div className="flex shrink-0 items-center gap-2 text-mac-secondary">{children}</div>
    </div>
  );
}
