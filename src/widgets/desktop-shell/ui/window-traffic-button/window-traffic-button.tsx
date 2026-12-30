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
        "flex h-3 w-3 items-center justify-center rounded-full border-[0.5px] border-black/15 text-black/55",
        isActive ? TONES[tone].on : cn("bg-mac-tertiary", TONES[tone].hover),
      )}
    >
      <span className="opacity-0 group-hover:opacity-100">{icon}</span>
    </button>
  );
}
