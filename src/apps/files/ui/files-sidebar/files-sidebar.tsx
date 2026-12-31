"use client";

import {
  AppWindow,
  ArrowDownCircle,
  Clock3,
  FileText,
  Folder,
  HardDrive,
  LayoutTemplate,
  Settings2,
  type LucideIcon,
} from "lucide-react";

import type { FileSystemNode } from "@/entities/file-system";
import { Sidebar, SidebarItem, SidebarSection } from "@/shared/ui/mac";

type FilesSidebarProps = {
  roots: FileSystemNode[];
  currentDirId: string | null;
  onNavigate: (nodeId: string | null) => void;
  isRecents: boolean;
  onShowRecents: () => void;
};

const ROOT_ICONS: Record<string, LucideIcon> = {
  "dir-desktop": AppWindow,
  "dir-documents": FileText,
  "dir-downloads": ArrowDownCircle,
  "dir-system": Settings2,
  "dir-templates": LayoutTemplate,
};

export function FilesSidebar({ roots, currentDirId, onNavigate, isRecents, onShowRecents }: FilesSidebarProps) {
  return (
    <Sidebar strip className="w-[180px]">
      <SidebarSection>
        <SidebarItem icon={<Clock3 className="h-4 w-4" />} selected={isRecents} onClick={onShowRecents}>
          Recents
        </SidebarItem>
      </SidebarSection>
      <SidebarSection title="Favorites">
        {roots.map((root) => {
          const Icon = ROOT_ICONS[root.id] ?? Folder;

          return (
            <SidebarItem
              key={root.id}
              icon={<Icon className="h-4 w-4" />}
              selected={currentDirId === root.id}
              onClick={() => onNavigate(root.id)}
            >
              {root.name}
            </SidebarItem>
          );
        })}
      </SidebarSection>
      <SidebarSection title="Locations">
        <SidebarItem
          icon={<HardDrive className="h-4 w-4" />}
          selected={currentDirId === null && !isRecents}
          onClick={() => onNavigate(null)}
        >
          PortOS HD
        </SidebarItem>
      </SidebarSection>
    </Sidebar>
  );
}
