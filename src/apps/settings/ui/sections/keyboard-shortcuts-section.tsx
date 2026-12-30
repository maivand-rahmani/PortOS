"use client";

import { useMemo, useState } from "react";

import {
  detectShortcutBindingConflict,
  type ShortcutBinding,
  type ShortcutPresetId,
} from "@/processes/os/sdk";

import { Button, Group, Row } from "@/shared/ui/mac";

import type { UseSettingsAppResult } from "../../model/use-settings-app";
import { ShortcutRecorder } from "./shortcut-recorder";

type KeyboardShortcutsSectionProps = Pick<
  UseSettingsAppResult,
  | "shortcutBindings"
  | "osSettings"
  | "updateShortcutBinding"
  | "resetShortcutBindings"
  | "formatShortcutBindingLabel"
>;

export function KeyboardShortcutsSection({
  shortcutBindings,
  osSettings,
  updateShortcutBinding,
  resetShortcutBindings,
  formatShortcutBindingLabel,
}: KeyboardShortcutsSectionProps) {
  const [editingId, setEditingId] = useState<ShortcutPresetId | null>(null);
  const [conflictMessageMap, setConflictMessageMap] = useState<Record<ShortcutPresetId, string>>({} as Record<ShortcutPresetId, string>);

  const bindingMap = useMemo(
    () => Object.fromEntries(shortcutBindings.map((binding) => [binding.id, binding])) as Record<ShortcutPresetId, (typeof shortcutBindings)[number]>,
    [shortcutBindings],
  );

  const handleStartEdit = (id: ShortcutPresetId) => {
    setEditingId(id);
    setConflictMessageMap((prev) => ({ ...prev, [id]: "" }));
  };

  const handleSave = async (id: ShortcutPresetId, nextBinding: ShortcutBinding) => {
    // Basic validation
    if (nextBinding.kind === "combo" && nextBinding.modifiers.length === 0) {
      setConflictMessageMap((prev) => ({ ...prev, [id]: "Combo must include at least one modifier." }));
      return;
    }

    if (nextBinding.kind === "sequence") {
      if (nextBinding.steps.length !== 2) {
        setConflictMessageMap((prev) => ({ ...prev, [id]: "Sequence must have exactly two steps." }));
        return;
      }
      if (nextBinding.steps[0] !== "space") {
        setConflictMessageMap((prev) => ({ ...prev, [id]: "Sequence must start with Space." }));
        return;
      }
    }

    const conflictId = detectShortcutBindingConflict(osSettings.shortcutBindings, id, nextBinding);

    if (conflictId) {
      setConflictMessageMap((prev) => ({ ...prev, [id]: `Conflicts with ${bindingMap[conflictId]?.label ?? conflictId}.` }));
      return;
    }

    const result = await updateShortcutBinding(id, nextBinding);

    if (result.conflictId) {
      setConflictMessageMap((prev) => ({ ...prev, [id]: `Conflicts with ${bindingMap[result.conflictId!]?.label ?? result.conflictId}.` }));
      return;
    }

    setEditingId(null);
    setConflictMessageMap((prev) => ({ ...prev, [id]: "" }));
  };

  return (
    <>
      <Group>
        {shortcutBindings.map((binding) => {
          const isEditing = editingId === binding.id;

          return (
            <Row
              key={binding.id}
              label={binding.label}
              detail={conflictMessageMap[binding.id] || (binding.scope === "app" ? "Active window only" : "System-wide")}
            >
              {isEditing ? (
                <>
                  <ShortcutRecorder
                    onCancel={() => setEditingId(null)}
                    onSave={(next) => void handleSave(binding.id, next)}
                  />
                  <Button onClick={() => setEditingId(null)}>Cancel</Button>
                </>
              ) : (
                <>
                  <kbd className="font-sans">{formatShortcutBindingLabel(binding.binding)}</kbd>
                  <Button onClick={() => handleStartEdit(binding.id)}>Edit</Button>
                </>
              )}
            </Row>
          );
        })}
      </Group>
      <div className="flex justify-end">
        <Button onClick={() => void resetShortcutBindings()}>Restore Defaults</Button>
      </div>
    </>
  );
}
