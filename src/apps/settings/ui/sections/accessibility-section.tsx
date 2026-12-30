"use client";

import { Group, Row, Switch } from "@/shared/ui/mac";

import type { UseSettingsAppResult } from "../../model/use-settings-app";

type AccessibilitySectionProps = Pick<UseSettingsAppResult, "osSettings" | "updateSettings">;

export function AccessibilitySection({ osSettings, updateSettings }: AccessibilitySectionProps) {
  return (
    <Group title="Display & Motion">
      <Row label="Reduce motion" detail="Limits animations throughout the interface.">
        <Switch
          label="Reduce motion"
          checked={osSettings.reduceMotion}
          onChange={(reduceMotion) => void updateSettings({ reduceMotion })}
        />
      </Row>
      <Row label="Reduce transparency" detail="Uses solid surfaces instead of blur.">
        <Switch
          label="Reduce transparency"
          checked={osSettings.reduceTransparency}
          onChange={(reduceTransparency) => void updateSettings({ reduceTransparency })}
        />
      </Row>
    </Group>
  );
}
