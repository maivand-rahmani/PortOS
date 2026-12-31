import { defineApp } from "@/processes/os/sdk/define-app";

import NotesIcon from "./icon";

export const notesAppConfig = defineApp({
  id: "notes",
  name: "Notes",
  description: "Notes with tags, pinning, and checklists, saved as files.",
  icon: NotesIcon,
  tint: "#facc15",
  category: "Productivity",
  order: 20,
  window: {
    width: 880,
    height: 560,
    minWidth: 620,
    minHeight: 380,
    chrome: "unified",
  },
  load: async () => {
    const appModule = await import("./ui/notes-app");

    return { component: appModule.NotesApp };
  },
});
