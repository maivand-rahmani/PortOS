import type { AppConfig } from "@/entities/app";

import EditorIcon from "./icon";

export const editorAppConfig: AppConfig = {
  id: "editor",
  name: "Editor",
  description:
    "Document editor with support for plain text, Markdown, JSON, and code files.",
  icon: EditorIcon,
  tint: "#7c3aed",
  window: {
    width: 860,
    height: 580,
    minWidth: 520,
    minHeight: 360,
  },
  load: async () => {
    const appModule = await import("./ui/editor-app/editor-app");

    return { component: appModule.EditorApp };
  },
};
