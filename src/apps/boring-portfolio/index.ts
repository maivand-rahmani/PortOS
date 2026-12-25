import type { AppConfig } from "@/entities/app";

import BoringPortfolioIcon from "./icon";

export const boringPortfolioAppConfig: AppConfig = {
  id: "boring-portfolio",
  name: "boring-portfolio.html",
  description: "Just a simple, boring portfolio page. Nothing else.",
  icon: BoringPortfolioIcon,
  tint: "#64748b",
  window: {
    width: 860,
    height: 600,
    minWidth: 340,
    minHeight: 420,
  },
  statusBar: {
    info: "A simple page about a developer.",
    sections: [
      {
        id: "boring-portfolio",
        label: "boring-portfolio.html",
        actions: [
          {
            id: "boring-portfolio-new-window",
            label: "New Window",
            command: { type: "new-window" },
            info: "Open the page once more.",
          },
        ],
      },
    ],
  },
  load: async () => {
    const appModule = await import("./ui/boring-portfolio-app");

    return { component: appModule.BoringPortfolioApp };
  },
};
