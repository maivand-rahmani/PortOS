import { useEffect, useRef, useState } from "react";
import { GlassBackdrop } from "@/shared/ui/glass";
import { SlidersHorizontal } from "lucide-react";

import { useOSStore } from "@/processes";
import { Button, Switch } from "@/shared/ui/mac";

export function ControlCenter({ onOpenSettings }: { onOpenSettings: () => void }) {
  const [isOpen, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const settings = useOSStore((state) => state.osSettings);
  const updateSettings = useOSStore((state) => state.updateSettings);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown, { capture: true });

    return () => window.removeEventListener("pointerdown", handlePointerDown, { capture: true });
  }, [isOpen]);

  const rows = [
    {
      label: "Dark Mode",
      checked: settings.colorScheme === "dark",
      onChange: (on: boolean) => void updateSettings({ colorScheme: on ? "dark" : "light" }),
    },
    {
      label: "Hide Dock",
      checked: settings.dockAutohide,
      onChange: (on: boolean) => void updateSettings({ dockAutohide: on }),
    },
    {
      label: "Reduce Motion",
      checked: settings.reduceMotion,
      onChange: (on: boolean) => void updateSettings({ reduceMotion: on }),
    },
    {
      label: "Reduce Transparency",
      checked: settings.reduceTransparency,
      onChange: (on: boolean) => void updateSettings({ reduceTransparency: on }),
    },
  ];

  return (
    <div ref={rootRef} className="relative h-full">
      <button
        type="button"
        aria-label="Control Center"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
        className="flex h-full items-center rounded px-2 hover:bg-white/20"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {isOpen ? (
        <div data-glass-host="" className="absolute right-0 top-full mt-1 w-64 rounded-2xl border border-mac-separator bg-mac-menu p-3 text-mac-label shadow-[0_10px_40px_rgba(0,0,0,0.3)] backdrop-blur-2xl">
        <GlassBackdrop />
          {rows.map((row) => (
            <div key={row.label} className="flex h-9 items-center justify-between">
              <span>{row.label}</span>
              <Switch label={row.label} checked={row.checked} onChange={row.onChange} />
            </div>
          ))}
          <Button
            className="mt-2 w-full"
            onClick={() => {
              setOpen(false);
              onOpenSettings();
            }}
          >
            System Settings…
          </Button>
        </div>
      ) : null}
    </div>
  );
}
