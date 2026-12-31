import { Pin } from "lucide-react";

import { cn } from "@/shared/lib";
import { SearchField, Toolbar } from "@/shared/ui/mac";

import { groupNotes } from "../model/notes-groups";
import { buildNoteExcerpt, formatNoteDate } from "../model/notes-storage";
import type { useNotesApp } from "../model/use-notes-app";

type NotesListProps = {
  app: ReturnType<typeof useNotesApp>;
  onOpen: () => void;
  className?: string;
};

export function NotesList({ app, onOpen, className }: NotesListProps) {
  return (
    <div
      className={cn(
        "flex w-[230px] shrink-0 flex-col border-r border-mac-separator @max-xl:min-h-0 @max-xl:w-full @max-xl:flex-1 @max-xl:border-r-0",
        className,
      )}
    >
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
          groupNotes(app.filteredNotes).map((group) => (
            <section key={group.title} aria-label={group.title}>
              <h3 className="px-3 pb-1 pt-2 text-[12px] font-bold text-mac-secondary">{group.title}</h3>
              {group.notes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  aria-current={note.id === app.activeNote?.id || undefined}
                  onClick={() => {
                    app.setActiveNoteId(note.id);
                    onOpen();
                  }}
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
              ))}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
