import { defineApp } from "@/processes/os/sdk/define-app";

import { openFileCommand } from "../shared/open-command";
import EditorIcon from "./icon";

export const editorAppConfig = defineApp({
  id: "editor",
  opens: ["txt", "md", "json", "csv", "html", "css", "ts", "tsx", "js", "jsx", "sh", "text/*"],
  commands: [openFileCommand("edit", "Open a file in the Editor")],
  name: "Editor",
  description:
    "Document editor with support for plain text, Markdown, JSON, and code files.",
  icon: EditorIcon,
  tint: "#7c3aed",
  category: "Productivity",
  order: 30,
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
});
