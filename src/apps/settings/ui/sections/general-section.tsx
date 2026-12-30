"use client";

import { Button, Group, Row } from "@/shared/ui/mac";

import type { UseSettingsAppResult } from "../../model/use-settings-app";

type GeneralSectionProps = Pick<
  UseSettingsAppResult,
  "processCount" | "windowCount" | "fsNodeCount" | "resetSettings"
>;

export function GeneralSection({ processCount, windowCount, fsNodeCount, resetSettings }: GeneralSectionProps) {
  return (
    <>
      <Group title="This PortOS">
        <Row label="Running processes">{processCount}</Row>
        <Row label="Open windows">{windowCount}</Row>
        <Row label="Files and folders">{fsNodeCount}</Row>
      </Group>
      <Group>
        <Row label="Reset settings" detail="Restores appearance and Dock defaults. Files are kept.">
          <Button onClick={() => void resetSettings()}>Reset…</Button>
        </Row>
      </Group>
    </>
  );
}
