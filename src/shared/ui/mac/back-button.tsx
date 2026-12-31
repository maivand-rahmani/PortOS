import { ChevronLeft } from "lucide-react";

/** Leaves a detail screen. Shown only where a window is too narrow for both panes. */
export function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="hidden h-11 shrink-0 items-center gap-0.5 pr-1 text-[15px] text-accent @max-xl:flex"
    >
      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      {label}
    </button>
  );
}
