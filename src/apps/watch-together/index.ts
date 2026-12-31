import { defineApp } from "@/processes/os/sdk/define-app";

import WatchTogetherIcon from "./icon";

export const watchTogetherAppConfig = defineApp({
  id: "watch-together",
  name: "Couch",
  description: "Watch YouTube together with friends, in sync.",
  icon: WatchTogetherIcon,
  tint: "#e8603c",
  category: "Entertainment",
  order: 70,
  window: {
    width: 980,
    height: 620,
    minWidth: 360,
    minHeight: 520,
    chrome: "unified",
  },
  load: async () => {
    const appModule = await import("./ui/watch-together-app");

    return { component: appModule.WatchTogetherApp };
  },
});
