"use client";

import { Button, Group, Row } from "@/shared/ui/mac";

import type { UseSettingsAppResult } from "../../model/use-settings-app";

type StorageSectionProps = Pick<UseSettingsAppResult, "fsNodeCount" | "exportVfs" | "clearVfs">;

export function StorageSection({ fsNodeCount, exportVfs, clearVfs }: StorageSectionProps) {
  const handleClear = () => {
    if (window.confirm("Delete every file in PortOS and restart? This cannot be undone.")) {
      void clearVfs();
    }
  };

  return (
    <>
      <Group title="PortOS HD">
        <Row label="Files and folders">{fsNodeCount}</Row>
        <Row label="Stored in">This browser (IndexedDB)</Row>
      </Group>
      <Group>
        <Row label="Export" detail="Download a JSON copy of all files.">
          <Button onClick={() => void exportVfs()}>Export…</Button>
        </Row>
        <Row label="Erase all content" detail="Permanently deletes every file and reloads PortOS.">
          <Button variant="destructive" onClick={handleClear}>
            Erase…
          </Button>
        </Row>
      </Group>
    </>
  );
}
