import { defineApp } from "@/processes/os/sdk/define-app";

import WatchTogetherIcon from "./icon";

export const watchTogetherAppConfig = defineApp({
  id: "watch-together",
  name: "Watch Together",
  description: "Watch a YouTube video in sync with friends.",
  icon: WatchTogetherIcon,
  tint: "#7c3aed",
  category: "Entertainment",
  order: 70,
  window: {
    width: 920,
    height: 600,
    minWidth: 640,
    minHeight: 460,
    chrome: "unified",
  },
  load: async () => {
    const appModule = await import("./ui/watch-together-app");

    return { component: appModule.WatchTogetherApp };
  },
});
