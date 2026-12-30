"use client";

import { cn } from "@/shared/lib";

import { GlassLayer } from "../liquid-glass/glass-layer";

import { useGlassSettings } from "./glass-settings";

/**
 * No light that follows the cursor. With it, every pointer move redrew the Dock's glass,
 * which made dragging a window feel heavy. (One object, so the glass is never rebuilt.)
 */
const STILL_LIGHT = { cursorLight: false, pointerLight: false };

const TINTS = { menu: "bg-mac-menu", dock: "bg-mac-dock", none: "" };

/**
 * Turns its parent into a liquid glass surface. The parent needs the
 * `data-glass-host` attribute and this must be its first child. The parent's own
 * background stays as the look without WebGL2.
 */
export function GlassBackdrop({ floating = false, tint = "menu" }: { floating?: boolean; tint?: keyof typeof TINTS }) {
  const { amount, disabled } = useGlassSettings();

  return (
    <>
      <GlassLayer
        surface="frosted"
        look={{ amount, adaptive: false }}
        floating={floating}
        swell={false}
        optics={STILL_LIGHT}
        disabled={disabled}
      />
      {/* A tint over the glass keeps text readable over any wallpaper. */}
      {disabled ? null : (
        <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0 -z-1 rounded-[inherit]", TINTS[tint])} />
      )}
    </>
  );
}
