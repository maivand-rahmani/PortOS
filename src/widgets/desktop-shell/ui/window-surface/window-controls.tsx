import { Maximize2, Minus, X } from "lucide-react";

import { cn } from "@/shared/lib";

import { WindowTrafficButton } from "../window-traffic-button";

type WindowControlsProps = {
  title: string;
  isActive: boolean;
  isFullscreen: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onToggleFullscreen: () => void;
  className?: string;
};

export function WindowControls({
  title,
  isActive,
  isFullscreen,
  onClose,
  onMinimize,
  onToggleFullscreen,
  className,
}: WindowControlsProps) {
  const iconClassName = "h-2 w-2 stroke-[3.5]";

  return (
    <div className={cn("group flex items-center gap-2", className)}>
      <WindowTrafficButton
        tone="red"
        isActive={isActive}
        icon={<X className={iconClassName} aria-hidden="true" />}
        label={`Close ${title}`}
        onClick={onClose}
      />
      <WindowTrafficButton
        tone="yellow"
        isActive={isActive}
        icon={<Minus className={iconClassName} aria-hidden="true" />}
        label={`Minimize ${title}`}
        onClick={onMinimize}
      />
      <WindowTrafficButton
        tone="green"
        isActive={isActive}
        icon={<Maximize2 className={iconClassName} aria-hidden="true" />}
        label={`${isFullscreen ? "Exit" : "Enter"} full screen ${title}`}
        onClick={onToggleFullscreen}
      />
    </div>
  );
}
