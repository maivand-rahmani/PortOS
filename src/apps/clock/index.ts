import type { AppConfig } from "@/entities/app";

import ClockIcon from "./icon";

export const clockAppConfig: AppConfig = {
  id: "clock",
  name: "Clock",
  description: "World clock, meeting planner, stopwatch, and timer.",
  icon: ClockIcon,
  tint: "#1c1c1e",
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
};
