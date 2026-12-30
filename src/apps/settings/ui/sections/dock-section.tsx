"use client";

import { Group, Row, Segmented, Switch } from "@/shared/ui/mac";

import { DOCK_ICON_SIZE_MAP, type DockIconSize } from "../../model/settings.types";
import type { UseSettingsAppResult } from "../../model/use-settings-app";

type DockSectionProps = Pick<UseSettingsAppResult, "osSettings" | "updateSettings">;

const SIZES: DockIconSize[] = ["small", "medium", "large"];

export function DockSection({ osSettings, updateSettings }: DockSectionProps) {
  return (
    <Group title="Dock">
      <Row label="Size">
        <Segmented
          label="Dock icon size"
          value={osSettings.dockIconSize}
          options={SIZES.map((size) => ({ value: size, label: DOCK_ICON_SIZE_MAP[size].label }))}
          onChange={(dockIconSize) => void updateSettings({ dockIconSize })}
        />
      </Row>
      <Row label="Automatically hide and show the Dock">
        <Switch
          label="Automatically hide the Dock"
          checked={osSettings.dockAutohide}
          onChange={(dockAutohide) => void updateSettings({ dockAutohide })}
        />
      </Row>
    </Group>
  );
}
