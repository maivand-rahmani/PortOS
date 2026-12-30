"use client";

import { useState } from "react";
import {
  Accessibility,
  HardDrive,
  Image,
  Keyboard,
  PanelBottom,
  Settings,
  SunMoon,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/shared/lib";
import { Sidebar, SidebarItem, SidebarSection, Toolbar, ToolbarTitle } from "@/shared/ui/mac";
import type { AppComponentProps } from "@/entities/app";

import { useSettingsApp } from "../model/use-settings-app";
import { WallpaperSection } from "./sections/wallpaper-section";
import { AppearanceSection } from "./sections/appearance-section";
import { DockSection } from "./sections/dock-section";
import { GeneralSection } from "./sections/general-section";
import { StorageSection } from "./sections/storage-section";
import { AccessibilitySection } from "./sections/accessibility-section";
import { KeyboardShortcutsSection } from "./sections/keyboard-shortcuts-section";

type SectionId = "wallpaper" | "appearance" | "dock" | "accessibility" | "shortcuts" | "storage" | "general";

const SECTIONS: Array<{ id: SectionId; label: string; icon: LucideIcon; tone: string }> = [
  { id: "general", label: "General", icon: Settings, tone: "bg-[#8e8e93]" },
  { id: "appearance", label: "Appearance", icon: SunMoon, tone: "bg-[#1c1c1e]" },
  { id: "accessibility", label: "Accessibility", icon: Accessibility, tone: "bg-[#0a84ff]" },
  { id: "dock", label: "Desktop & Dock", icon: PanelBottom, tone: "bg-[#48484a]" },
  { id: "wallpaper", label: "Wallpaper", icon: Image, tone: "bg-[#32ade6]" },
  { id: "shortcuts", label: "Keyboard", icon: Keyboard, tone: "bg-[#636366]" },
  { id: "storage", label: "Storage", icon: HardDrive, tone: "bg-[#8e8e93]" },
];

export function SettingsApp({}: AppComponentProps) {
  const [activeSection, setActiveSection] = useState<SectionId>("general");

  const {
    osSettings,
    shortcutBindings,
    wallpaperId,
    customWallpaperDataUrl,
    processCount,
    windowCount,
    fsNodeCount,
    updateSettings,
    setWallpaperId,
    setCustomWallpaper,
    updateShortcutBinding,
    resetShortcutBindings,
    formatShortcutBindingLabel,
    exportVfs,
    clearVfs,
    resetSettings,
  } = useSettingsApp();

  const active = SECTIONS.find((section) => section.id === activeSection);

  return (
    <div className="flex h-full">
      <Sidebar className="w-[210px]">
        <SidebarSection>
          {SECTIONS.map(({ id, label, icon: Icon, tone }) => (
            <SidebarItem key={id} selected={id === activeSection} onClick={() => setActiveSection(id)}>
              <span className="flex items-center gap-2">
                <span className={cn("flex h-5 w-5 items-center justify-center rounded-[5px] text-white in-data-window-inactive:grayscale", tone)}>
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {label}
              </span>
            </SidebarItem>
          ))}
        </SidebarSection>
      </Sidebar>

      <div className="flex min-w-0 flex-1 flex-col">
        <Toolbar>
          <ToolbarTitle title={active?.label ?? "Settings"} />
        </Toolbar>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {activeSection === "wallpaper" && (
              <WallpaperSection
                wallpaperId={wallpaperId}
                customWallpaperDataUrl={customWallpaperDataUrl}
                setWallpaperId={setWallpaperId}
                setCustomWallpaper={setCustomWallpaper}
              />
            )}
            {activeSection === "appearance" && (
              <AppearanceSection osSettings={osSettings} updateSettings={updateSettings} />
            )}
            {activeSection === "dock" && (
              <DockSection osSettings={osSettings} updateSettings={updateSettings} />
            )}
            {activeSection === "accessibility" && (
              <AccessibilitySection osSettings={osSettings} updateSettings={updateSettings} />
            )}
            {activeSection === "shortcuts" && (
              <KeyboardShortcutsSection
                shortcutBindings={shortcutBindings}
                osSettings={osSettings}
                updateShortcutBinding={updateShortcutBinding}
                resetShortcutBindings={resetShortcutBindings}
                formatShortcutBindingLabel={formatShortcutBindingLabel}
              />
            )}
            {activeSection === "storage" && (
              <StorageSection
                fsNodeCount={fsNodeCount}
                exportVfs={exportVfs}
                clearVfs={clearVfs}
              />
            )}
            {activeSection === "general" && (
              <GeneralSection
                processCount={processCount}
                windowCount={windowCount}
                fsNodeCount={fsNodeCount}
                resetSettings={resetSettings}
              />
            )}
        </div>
      </div>
    </div>
  );
}
