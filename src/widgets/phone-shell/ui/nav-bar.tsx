import { useRef } from "react";
import { Layers, Search } from "lucide-react";

import { cn } from "@/shared/lib";

type NavBarProps = {
  overApp: boolean;
  onHome: () => void;
  onSwitcher: () => void;
  onSearch: () => void;
};

const SWIPE = 24;
const SIDE = "flex h-11 w-16 items-center justify-center rounded-full active:bg-mac-fill";

/** Open apps, home and search. The home bar also takes an upward swipe. */
export function NavBar({ overApp, onHome, onSwitcher, onSearch }: NavBarProps) {
  const startY = useRef<number | null>(null);

  return (
    <nav
      className={cn(
        "relative z-20 flex shrink-0 select-none items-center justify-between px-4 pb-[env(safe-area-inset-bottom)]",
        overApp ? "bg-mac-content text-mac-secondary" : "text-white",
      )}
    >
      <button type="button" aria-label="Open apps" onClick={onSwitcher} className={SIDE}>
        <Layers className="h-5 w-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Home"
        onClick={onHome}
        onPointerDown={(event) => {
          startY.current = event.clientY;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={(event) => {
          if (startY.current !== null && startY.current - event.clientY > SWIPE) {
            onHome();
          }

          startY.current = null;
        }}
        className="flex h-11 flex-1 touch-none items-center justify-center"
      >
        <span className="h-[5px] w-32 rounded-full bg-current opacity-80" />
      </button>
      <button type="button" aria-label="Spotlight search" onClick={onSearch} className={SIDE}>
        <Search className="h-5 w-5" aria-hidden="true" />
      </button>
    </nav>
  );
}
