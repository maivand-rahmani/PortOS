// ── OS Settings Types ────────────────────────────────────────────────────────

import type { SystemShortcutBindings } from "@/processes/os/model/shortcut-manager/shortcut-manager.types";
import { DEFAULT_SYSTEM_SHORTCUT_BINDINGS } from "@/processes/os/model/shortcut-manager";

export type ColorScheme = "light" | "dark" | "system";

export type AccentColor =
  | "blue"
  | "purple"
  | "pink"
  | "orange"
  | "green"
  | "red";

export type DockIconSize = "small" | "medium" | "large";

export type OSSettings = {
  colorScheme: ColorScheme;
  accentColor: AccentColor;
  dockIconSize: DockIconSize;
  dockAutohide: boolean;
  reduceMotion: boolean;
  reduceTransparency: boolean;
  /** Liquid Glass opacity: 0 is clear, 100 is fully tinted. */
  glassTint: number;
  shortcutBindings: SystemShortcutBindings;
};

// ── Defaults ─────────────────────────────────────────────────────────────────

export const DEFAULT_OS_SETTINGS: OSSettings = {
  colorScheme: "light",
  accentColor: "blue",
  dockIconSize: "medium",
  dockAutohide: false,
  reduceMotion: false,
  reduceTransparency: false,
  glassTint: 50,
  shortcutBindings: DEFAULT_SYSTEM_SHORTCUT_BINDINGS,
};

// ── Accent Color Map ──────────────────────────────────────────────────────────

export const ACCENT_COLOR_MAP: Record<AccentColor, { label: string; value: string }> = {
  blue: { label: "Blue", value: "#0a84ff" },
  purple: { label: "Purple", value: "#bf5af2" },
  pink: { label: "Pink", value: "#ff375f" },
  orange: { label: "Orange", value: "#ff9f0a" },
  green: { label: "Green", value: "#30d158" },
  red: { label: "Red", value: "#ff453a" },
};

// ── Dock Icon Size Map ────────────────────────────────────────────────────────

export const DOCK_ICON_SIZE_MAP: Record<DockIconSize, { label: string; px: number }> = {
  small: { label: "Small", px: 44 },
  medium: { label: "Medium", px: 52 },
  large: { label: "Large", px: 64 },
};
