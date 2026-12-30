import { motion } from "framer-motion";

import type { WindowRenderItem } from "../../model/desktop-shell.types";

type MissionControlWindowThumbProps = {
  item: WindowRenderItem;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
};

export function MissionControlWindowThumb({
  item,
  index,
  isSelected,
  onSelect,
}: MissionControlWindowThumbProps) {
  return (
    <motion.button
      layout
      type="button"
      onClick={onSelect}
      className="absolute overflow-hidden rounded-[10px] border border-mac-separator bg-mac-window text-left text-mac-label shadow-[0_24px_60px_rgba(0,0,0,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      style={{
        left: `${16 + index * 8}%`,
        top: `${14 + index * 5}%`,
        width: "42%",
        height: "58%",
        zIndex: 20 + index,
      }}
      animate={{
        scale: isSelected ? 1.02 : 1,
        opacity: 1,
      }}
      initial={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      <div className="flex h-8 items-center justify-center border-b border-mac-separator bg-mac-toolbar px-4 font-semibold">
        {item.window.title}
      </div>
      <div className="flex h-[calc(100%-2rem)] items-center justify-center text-mac-secondary">
        <item.app.icon className="h-24 w-24" aria-label={item.app.name} />
      </div>
    </motion.button>
  );
}
