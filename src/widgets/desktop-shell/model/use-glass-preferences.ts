"use client";

import { useMemo, useSyncExternalStore } from "react";

import { useOSStore } from "@/processes";
import { ACCENT_COLOR_MAP } from "@/processes/os/model/settings/settings.types";
import type { GlassSettings } from "@/shared/ui/glass";

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);

  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  return () => observer.disconnect();
}

const readDark = () => document.documentElement.dataset.theme === "dark";

/** Appearance settings in the form the glass needs them. */
export function useGlassPreferences(): GlassSettings {
  const settings = useOSStore((state) => state.osSettings);
  const dark = useSyncExternalStore(subscribeToTheme, readDark, () => false);

  return useMemo(
    () => ({
      amount: (settings.glassTint ?? 50) / 100,
      disabled: settings.reduceTransparency,
      accent: ACCENT_COLOR_MAP[settings.accentColor]?.value ?? ACCENT_COLOR_MAP.blue.value,
      dark,
    }),
    [settings.glassTint, settings.reduceTransparency, settings.accentColor, dark],
  );
}
