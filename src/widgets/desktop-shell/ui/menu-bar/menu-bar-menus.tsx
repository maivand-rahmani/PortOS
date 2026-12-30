import { useEffect, useRef, useState } from "react";
import { GlassBackdrop } from "@/shared/ui/glass";
import { Check } from "lucide-react";

import { cn } from "@/shared/lib";

import type { MenuBarMenu } from "../../model/menu-bar.types";
import { MenuLogo } from "./menu-logo";

export function MenuBarMenus({ menus }: { menus: MenuBarMenu[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!openId) {
      return undefined;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) {
        setOpenId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenId(null);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown, { capture: true });
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, { capture: true });
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openId]);

  return (
    <nav ref={navRef} className="flex h-full min-w-0 items-center" aria-label="Menu bar">
      {menus.map((menu) => (
        <div
          key={menu.id}
          className={cn(
            "relative h-full",
            !["system", "app", "file"].includes(menu.id) && "hidden sm:block",
          )}
        >
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={openId === menu.id}
            aria-label={menu.id === "system" ? menu.label : undefined}
            onClick={() => setOpenId(openId === menu.id ? null : menu.id)}
            onPointerEnter={() => openId && setOpenId(menu.id)}
            className={cn(
              "flex h-full items-center whitespace-nowrap rounded px-2.5",
              menu.id === "app" && "font-bold",
              openId === menu.id && "bg-white/30 dark:bg-white/20",
            )}
          >
            {menu.id === "system" ? <MenuLogo /> : menu.label}
          </button>

          {openId === menu.id ? (
            <div
              role="menu"
              data-glass-host=""
              className="absolute left-0 top-full mt-px min-w-[220px] rounded-lg border border-mac-separator bg-mac-menu p-1 text-mac-label shadow-[0_10px_40px_rgba(0,0,0,0.3)] backdrop-blur-2xl"
            >
              <GlassBackdrop />
              {menu.items.map((item) =>
                item.kind === "separator" ? (
                  <div key={item.id} className="mx-2 my-1 h-px bg-mac-separator" />
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={() => {
                      setOpenId(null);
                      item.onSelect();
                    }}
                    className="flex h-[22px] w-full items-center gap-1 whitespace-nowrap rounded pl-1 pr-4 text-left enabled:hover:bg-accent enabled:hover:text-white disabled:text-mac-tertiary"
                  >
                    <span className="flex w-4 justify-center">
                      {item.checked ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                    </span>
                    {item.label}
                  </button>
                ),
              )}
            </div>
          ) : null}
        </div>
      ))}
    </nav>
  );
}
