"use client";

import { useState } from "react";

import type { AppComponentProps } from "@/entities/app";

import { useBackHandler } from "@/processes/os/sdk";
import { cn } from "@/shared/lib";

import { useNotesApp } from "../model/use-notes-app";
import { NotesEditor } from "./notes-editor";
import { NotesList } from "./notes-list";
import { NotesSidebar } from "./notes-sidebar";

export function NotesApp({ windowId }: AppComponentProps) {
  const app = useNotesApp(windowId);

  /** Narrow windows show the list or one note, not both. */
  const [opened, setOpened] = useState(false);
  const isOpen = opened && app.activeNote !== null && app.activeNote !== undefined;

  useBackHandler(windowId, isOpen, () => setOpened(false));

  return (
    <div className="flex h-full @max-xl:flex-col">
      <NotesSidebar app={app} className={cn(isOpen && "@max-xl:hidden")} />
      <NotesList app={app} onOpen={() => setOpened(true)} className={cn(isOpen && "@max-xl:hidden")} />
      <NotesEditor
        app={app}
        onOpen={() => setOpened(true)}
        onBack={() => setOpened(false)}
        className={cn(!isOpen && "@max-xl:hidden")}
      />
      {/* The list's own way to start a note, where the editor's toolbar is hidden. */}
      {isOpen ? null : (
        <button
          type="button"
          onClick={() => {
            app.createNote();
            setOpened(true);
          }}
          className="hidden h-12 shrink-0 border-t border-mac-separator text-[16px] font-medium text-accent @max-xl:block"
        >
          New Note
        </button>
      )}
    </div>
  );
}
