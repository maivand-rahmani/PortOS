import { Pin } from "lucide-react";

import { cn } from "@/shared/lib";
import { SearchField, Toolbar } from "@/shared/ui/mac";

import { buildNoteExcerpt, formatNoteDate } from "../model/notes-storage";
import type { useNotesApp } from "../model/use-notes-app";

export function NotesList({ app }: { app: ReturnType<typeof useNotesApp> }) {
  return (
    <div className="flex w-[230px] shrink-0 flex-col border-r border-mac-separator">
      <Toolbar className="bg-mac-content">
        <SearchField
          className="w-full"
          placeholder="Search"
          value={app.query}
          onChange={(event) => app.setQuery(event.target.value)}
        />
      </Toolbar>
      <div className="min-h-0 flex-1 overflow-auto p-2">
        {app.filteredNotes.length === 0 ? (
          <p className="pt-6 text-center text-mac-secondary">No notes</p>
        ) : (
          app.filteredNotes.map((note) => (
            <button
              key={note.id}
              type="button"
              aria-current={note.id === app.activeNote?.id || undefined}
              onClick={() => app.setActiveNoteId(note.id)}
              className={cn(
                "block w-full rounded-lg px-3 py-2 text-left",
                note.id === app.activeNote?.id && "bg-[#ffd60a]/40",
              )}
            >
              <span className="flex items-center gap-1">
                <span className="min-w-0 flex-1 truncate font-semibold">{note.title || "New Note"}</span>
                {note.isPinned ? <Pin className="h-3 w-3 text-[#ff9f0a]" aria-label="Pinned" /> : null}
              </span>
              <span className="block truncate text-[12px] text-mac-secondary">
                {formatNoteDate(note.updatedAt)} · {buildNoteExcerpt(note.body) || "No additional text"}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
