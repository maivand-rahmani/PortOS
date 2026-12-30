import { motion } from "framer-motion";

import { GlassBackdrop } from "@/shared/ui/glass";
import type { DockMenuAction, DockMenuModel } from "../../model/desktop-shell.types";

type DockMenuProps = {
  menu: DockMenuModel;
  onAction: (action: DockMenuAction) => void;
};

export function DockMenu({ menu, onAction }: DockMenuProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12 }}
      role="menu"
      aria-label={menu.item.app.name}
      data-glass-host=""
      className="pointer-events-auto absolute z-[550] w-[220px] rounded-lg border border-mac-separator bg-mac-menu p-1 text-mac-label shadow-[0_10px_40px_rgba(0,0,0,0.3)] backdrop-blur-2xl"
      style={{ left: menu.position.x, bottom: menu.position.y }}
    >
      <GlassBackdrop />
      {menu.entries.map((entry) =>
        entry.kind === "separator" ? (
          <div key={entry.key} className="mx-2 my-1 h-px bg-mac-separator" />
        ) : (
          <button
            key={`${entry.action.id}-${"windowId" in entry.action ? entry.action.windowId : entry.action.appId}`}
            type="button"
            role="menuitem"
            onClick={() => onAction(entry.action)}
            className="flex h-[22px] w-full items-center truncate rounded px-2.5 text-left text-[13px] hover:bg-accent hover:text-white"
          >
            {entry.action.label}
          </button>
        ),
      )}
    </motion.div>
  );
}
