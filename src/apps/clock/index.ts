import { defineApp } from "@/processes/os/sdk/define-app";

import ClockIcon from "./icon";

export const clockAppConfig = defineApp({
  id: "clock",
  name: "Clock",
  description: "World clock, meeting planner, stopwatch, and timer.",
  icon: ClockIcon,
  tint: "#1c1c1e",
  category: "Utilities",
  order: 60,
  window: {
    width: 760,
    height: 540,
    minWidth: 560,
    minHeight: 420,
    chrome: "unified",
  },
  load: async () => {
    const appModule = await import("./ui/clock-app");

    return { component: appModule.ClockApp };
  },
});
