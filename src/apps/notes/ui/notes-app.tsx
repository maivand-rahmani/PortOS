"use client";

import type { AppComponentProps } from "@/entities/app";

import { useNotesApp } from "../model/use-notes-app";
import { NotesEditor } from "./notes-editor";
import { NotesList } from "./notes-list";
import { NotesSidebar } from "./notes-sidebar";

export function NotesApp({ windowId }: AppComponentProps) {
  const app = useNotesApp(windowId);

  return (
    <div className="flex h-full">
      <NotesSidebar app={app} />
      <NotesList app={app} />
      <NotesEditor app={app} />
    </div>
  );
}
