import { defineApp } from "@/processes/os/sdk/define-app";

import RewindIcon from "./icon";

export const rewindAppConfig = defineApp({
  id: "rewind",
  name: "Rewind",
  description: "A year in review of your Telegram and WhatsApp chats. Nothing leaves the device.",
  icon: RewindIcon,
  tint: "#7c3aed",
  category: "Social",
  order: 66,
  window: {
    width: 760,
    height: 720,
    minWidth: 360,
    minHeight: 520,
    // The story is tall: give it the whole screen.
    launchMaximized: true,
    chrome: "unified",
  },
  load: async () => {
    const appModule = await import("./ui/rewind-app");

    return { component: appModule.RewindApp };
  },
});
