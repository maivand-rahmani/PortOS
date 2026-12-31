import { useState } from "react";
import { Copy, ListChecks, Pin, SquarePen, Trash2 } from "lucide-react";

import { cn } from "@/shared/lib";
import { BackButton, IconButton, Toolbar, ToolbarGroup } from "@/shared/ui/mac";

import { toggleChecklistLine } from "../model/notes-checklist";
import { buildNoteChecklistProgress, formatNoteDate, type NoteItem } from "../model/notes-storage";
import type { useNotesApp } from "../model/use-notes-app";
import { NotesChecklist } from "./notes-checklist";

/** Keeps what is being typed, so a trailing comma is not lost while tags are parsed. */
function TagsInput({ note, onChange }: { note: NoteItem; onChange: (tags: string[]) => void }) {
  const [text, setText] = useState(note.tags.join(", "));

  return (
    <input
      aria-label="Tags"
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        onChange(event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean));
      }}
      placeholder="Add tags, separated by commas"
      className="w-full bg-transparent text-[12px] text-mac-secondary outline-none"
    />
  );
}

type NotesEditorProps = {
  app: ReturnType<typeof useNotesApp>;
  onOpen: () => void;
  onBack: () => void;
  className?: string;
};

export function NotesEditor({ app, onOpen, onBack, className }: NotesEditorProps) {
  const note = app.activeNote;
  const progress = note ? buildNoteChecklistProgress(note.body) : null;

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)}>
      <Toolbar className="justify-end bg-mac-content">
        <BackButton label="Notes" onClick={onBack} />
        <ToolbarGroup className="mr-auto">
          <IconButton
            label="New note"
            onClick={() => {
              app.createNote();
              onOpen();
            }}
          >
            <SquarePen className="h-4 w-4" />
          </IconButton>
        </ToolbarGroup>
        <ToolbarGroup>
          <IconButton label="Add checklist" disabled={!note} onClick={app.insertChecklistStarter}>
            <ListChecks className="h-4 w-4" />
          </IconButton>
          <IconButton
            label={note?.isPinned ? "Unpin note" : "Pin note"}
            active={note?.isPinned}
            disabled={!note}
            onClick={() => app.updateActiveNote((current) => ({ ...current, isPinned: !current.isPinned }))}
          >
            <Pin className="h-4 w-4" />
          </IconButton>
          <IconButton label="Duplicate note" disabled={!note} onClick={app.duplicateActiveNote}>
            <Copy className="h-4 w-4" />
          </IconButton>
          <IconButton label="Delete note" disabled={!note} onClick={app.deleteActiveNote}>
            <Trash2 className="h-4 w-4" />
          </IconButton>
        </ToolbarGroup>
      </Toolbar>

      {note ? (
        <div key={note.id} className="flex min-h-0 flex-1 flex-col px-6 py-3 @max-xl:px-4">
          <p className="text-center text-[11px] text-mac-secondary">
            {formatNoteDate(note.updatedAt)}
            {progress ? ` · ${progress.completed} of ${progress.total} done` : ""}
          </p>
          <input
            aria-label="Title"
            value={note.title}
            onChange={(event) => app.updateActiveNote((current) => ({ ...current, title: event.target.value }))}
            placeholder="Title"
            className="mt-2 w-full bg-transparent text-[22px] font-bold outline-none"
          />
          <TagsInput note={note} onChange={(tags) => app.updateActiveNote((current) => ({ ...current, tags }))} />
          <NotesChecklist
            body={note.body}
            onToggle={(line) =>
              app.updateActiveNote((current) => ({ ...current, body: toggleChecklistLine(current.body, line) }))
            }
          />
          <textarea
            aria-label="Note"
            value={note.body}
            onChange={(event) => app.updateActiveNote((current) => ({ ...current, body: event.target.value }))}
            placeholder="Start writing…"
            className="mt-3 min-h-0 flex-1 resize-none bg-transparent text-[14px] leading-6 caret-[#ff9f0a] outline-none"
          />
        </div>
      ) : (
        <p className="m-auto text-mac-secondary">No note selected</p>
      )}
    </div>
  );
}
