import { Folder, Hash, Pin } from "lucide-react";

import { Sidebar, SidebarItem, SidebarSection } from "@/shared/ui/mac";

import type { useNotesApp } from "../model/use-notes-app";

export function NotesSidebar({ app }: { app: ReturnType<typeof useNotesApp> }) {
  const views = [
    { id: "all", label: "All Notes", count: app.notes.length, icon: <Folder className="h-4 w-4" /> },
    { id: "pinned", label: "Pinned", count: app.pinnedCount, icon: <Pin className="h-4 w-4" /> },
    { id: "untagged", label: "Untagged", count: app.untaggedCount, icon: <Folder className="h-4 w-4" /> },
  ] as const;

  return (
    <Sidebar className="w-[170px]">
      <SidebarSection>
        {views.map((view) => (
          <SidebarItem
            key={view.id}
            icon={view.icon}
            detail={view.count}
            selected={app.selectedView === view.id && !app.selectedTag}
            onClick={() => {
              app.setSelectedView(view.id);
              app.setSelectedTag(null);
            }}
          >
            {view.label}
          </SidebarItem>
        ))}
      </SidebarSection>
      {app.availableTags.length > 0 ? (
        <SidebarSection title="Tags">
          {app.availableTags.map((tag) => (
            <SidebarItem
              key={tag}
              icon={<Hash className="h-4 w-4" />}
              selected={app.selectedTag === tag}
              onClick={() => app.setSelectedTag(app.selectedTag === tag ? null : tag)}
            >
              {tag}
            </SidebarItem>
          ))}
        </SidebarSection>
      ) : null}
    </Sidebar>
  );
}
