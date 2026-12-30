"use client";

import { Folder, HardDrive } from "lucide-react";

import type { FileSystemNode } from "@/entities/file-system";
import { Sidebar, SidebarItem, SidebarSection } from "@/shared/ui/mac";

type FilesSidebarProps = {
  roots: FileSystemNode[];
  currentDirId: string | null;
  onNavigate: (nodeId: string | null) => void;
};

export function FilesSidebar({ roots, currentDirId, onNavigate }: FilesSidebarProps) {
  return (
    <Sidebar className="w-[170px]">
      <SidebarSection title="Favorites">
        {roots.map((root) => (
          <SidebarItem
            key={root.id}
            icon={<Folder className="h-4 w-4" />}
            selected={currentDirId === root.id}
            onClick={() => onNavigate(root.id)}
          >
            {root.name}
          </SidebarItem>
        ))}
      </SidebarSection>
      <SidebarSection title="Locations">
        <SidebarItem
          icon={<HardDrive className="h-4 w-4" />}
          selected={currentDirId === null}
          onClick={() => onNavigate(null)}
        >
          PortOS HD
        </SidebarItem>
      </SidebarSection>
    </Sidebar>
  );
}
