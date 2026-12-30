import { useRef } from "react";
import { motion, useSpring, useTransform, type MotionValue } from "framer-motion";

import { cn } from "@/shared/lib";
import type { WindowPosition } from "@/entities/window";

import type { DockAppState } from "../../model/desktop-shell.types";

/** Distance in pixels over which the pointer magnifies neighbouring icons. */
const MAGNIFY_RANGE = 130;
const MAGNIFY_SCALE = 0.55;

type DockAppButtonProps = {
  item: DockAppState;
  pointerX: MotionValue<number>;
  onActivate: () => void;
  onOpenMenu: (anchor: WindowPosition) => void;
};

export function DockAppButton({ item, pointerX, onActivate, onOpenMenu }: DockAppButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const Icon = item.app.icon;
  const scale = useSpring(
    useTransform(pointerX, (x) => {
      const rect = ref.current?.getBoundingClientRect();

      if (!rect || !Number.isFinite(x)) {
        return 1;
      }

      const distance = Math.abs(x - rect.left - rect.width / 2);

      return 1 + MAGNIFY_SCALE * Math.max(0, 1 - distance / MAGNIFY_RANGE);
    }),
    { stiffness: 400, damping: 30 },
  );
  const width = useTransform(scale, (value) => `calc(var(--dock-icon-size) * ${value})`);

  return (
    <motion.button
      ref={ref}
      type="button"
      style={{ width, height: width }}
      onClick={onActivate}
      onContextMenu={(event) => {
        event.preventDefault();
        onOpenMenu({ x: event.clientX, y: window.innerHeight - event.clientY });
      }}
      whileTap={{ filter: "brightness(0.7)" }}
      className="group relative shrink-0 focus-visible:outline-2 focus-visible:outline-white"
      aria-label={item.openCount > 0 ? `${item.app.name}, ${item.openCount} open` : item.app.name}
    >
      <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-mac-menu px-2.5 py-1 text-[13px] text-mac-label opacity-0 shadow-lg backdrop-blur-xl group-hover:opacity-100 group-focus-visible:opacity-100">
        {item.app.name}
      </span>
      <Icon className="h-full w-full" aria-hidden="true" />
      <span
        aria-hidden="true"
        className={cn(
          "absolute -bottom-[7px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-black/70 dark:bg-white/85",
          !item.isRunning && "hidden",
        )}
      />
    </motion.button>
  );
}
