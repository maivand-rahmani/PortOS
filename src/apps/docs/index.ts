import { defineApp } from "@/processes/os/sdk/define-app";

import DocsIcon from "./icon";

export const docsAppConfig = defineApp({
  id: "docs",
  name: "Docs",
  description: "Project documentation viewer.",
  icon: DocsIcon,
  tint: "#0f172a",
  category: "Productivity",
  order: 80,
  window: {
    width: 860,
    height: 580,
    minWidth: 560,
    minHeight: 380,
    chrome: "unified",
  },
  load: async () => {
    const appModule = await import("./ui/docs-app");

    return { component: appModule.DocsApp };
  },
});
