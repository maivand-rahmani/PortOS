"use client";

import { Check } from "lucide-react";

import { cn } from "@/shared/lib";
import { Group, Row } from "@/shared/ui/mac";

import { ACCENT_COLOR_MAP, type AccentColor, type ColorScheme } from "../../model/settings.types";
import type { UseSettingsAppResult } from "../../model/use-settings-app";

type AppearanceSectionProps = Pick<UseSettingsAppResult, "osSettings" | "updateSettings">;

const SCHEMES: Array<{ id: ColorScheme; label: string; swatch: string }> = [
  { id: "light", label: "Light", swatch: "bg-[#eceef2]" },
  { id: "dark", label: "Dark", swatch: "bg-[#2a2a2e]" },
  { id: "system", label: "Auto", swatch: "bg-[linear-gradient(90deg,#eceef2_50%,#2a2a2e_50%)]" },
];

export function AppearanceSection({ osSettings, updateSettings }: AppearanceSectionProps) {
  return (
    <Group>
      <Row label="Appearance">
        {SCHEMES.map((scheme) => (
          <button
            key={scheme.id}
            type="button"
            aria-pressed={osSettings.colorScheme === scheme.id}
            onClick={() => void updateSettings({ colorScheme: scheme.id })}
            className="flex flex-col items-center gap-1 text-[11px] text-mac-label"
          >
            <span
              className={cn(
                "h-10 w-16 rounded-md border border-mac-separator",
                scheme.swatch,
                osSettings.colorScheme === scheme.id && "outline-3 outline-accent",
              )}
            />
            {scheme.label}
          </button>
        ))}
      </Row>
      <Row label="Accent color">
        {(Object.keys(ACCENT_COLOR_MAP) as AccentColor[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-label={`${ACCENT_COLOR_MAP[id].label} accent`}
            aria-pressed={osSettings.accentColor === id}
            onClick={() => void updateSettings({ accentColor: id })}
            className="flex h-4 w-4 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: ACCENT_COLOR_MAP[id].value }}
          >
            {osSettings.accentColor === id ? <Check className="h-3 w-3 stroke-3" aria-hidden="true" /> : null}
          </button>
        ))}
      </Row>
      <Row label="Liquid Glass" detail="From clear to fully tinted.">
        <span className="text-[11px]">Clear</span>
        <input
          type="range"
          aria-label="Liquid Glass tint"
          min={0}
          max={100}
          value={osSettings.glassTint}
          onChange={(event) => void updateSettings({ glassTint: Number(event.target.value) })}
          className="w-32 accent-accent"
        />
        <span className="text-[11px]">Tinted</span>
      </Row>
    </Group>
  );
}
