import type { ReactNode } from "react";

import { cn } from "@/shared/lib";

type WindowTrafficButtonProps = {
  tone: "red" | "yellow" | "green";
  icon: ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
};

const TONES = {
  red: { on: "bg-[#ff5f57]", hover: "group-hover:bg-[#ff5f57]" },
  yellow: { on: "bg-[#febc2e]", hover: "group-hover:bg-[#febc2e]" },
  green: { on: "bg-[#28c840]", hover: "group-hover:bg-[#28c840]" },
};

export function WindowTrafficButton({ tone, icon, label, isActive, onClick }: WindowTrafficButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex h-3.5 w-3.5 items-center justify-center rounded-full text-black/60 shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.28),inset_0_2px_2px_rgba(255,255,255,0.55),inset_0_-1.5px_2px_rgba(0,0,0,0.18)]",
        isActive ? TONES[tone].on : cn("bg-mac-tertiary", TONES[tone].hover),
      )}
    >
      <span className="opacity-0 group-hover:opacity-100">{icon}</span>
    </button>
  );
}
