import { defineApp } from "@/processes/os/sdk/define-app";

import FilesIcon from "./icon";

export const filesAppConfig = defineApp({
  id: "files",
  opensFolders: true,
  name: "Files",
  description: "File manager with tree navigation, grid and list views, search, and file preview.",
  icon: FilesIcon,
  tint: "#2563eb",
  category: "Utilities",
  order: 10,
  window: {
    width: 820,
    height: 520,
    minWidth: 560,
    minHeight: 360,
    chrome: "unified",
  },
  load: async () => {
    const appModule = await import("./ui/files-app/files-app");

    return { component: appModule.FilesApp };
  },
});
