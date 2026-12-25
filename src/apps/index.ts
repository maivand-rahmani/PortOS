import type { AppConfig } from "@/entities/app";
import { PORTFOLIO_ORIGIN } from "@/shared/lib/portfolio-site";

import { aiAgentAppConfig } from "./ai-agent";
import { blogAppConfig } from "./blog";
import { boringPortfolioAppConfig } from "./boring-portfolio";
import { calculatorAppConfig } from "./calculator";
import { clockAppConfig } from "./clock";
import { contactAppConfig } from "./contact";
import { docsAppConfig } from "./docs";
import { editorAppConfig } from "./editor";
import { filesAppConfig } from "./files";
import { notesAppConfig } from "./notes";
import { portfolioAppConfig } from "./portfolio";
import { resumeAppConfig } from "./resume";
import { settingsAppConfig } from "./settings";
import { systemInfoAppConfig } from "./system-info";
import { terminalAppConfig } from "./terminal";

export const installedApps: AppConfig[] = [
  aiAgentAppConfig,
  terminalAppConfig,
  docsAppConfig,
  blogAppConfig,
  contactAppConfig,
  portfolioAppConfig,
  resumeAppConfig,
  systemInfoAppConfig,
  calculatorAppConfig,
  notesAppConfig,
  clockAppConfig,
  editorAppConfig,
  filesAppConfig,
  settingsAppConfig,
  // Without the address of the portfolio there is nothing to open.
  ...(PORTFOLIO_ORIGIN ? [boringPortfolioAppConfig] : []),
];

export { aiAgentAppConfig };
export { terminalAppConfig };
export { docsAppConfig };
export { blogAppConfig };
export { boringPortfolioAppConfig };
export { contactAppConfig };
export { portfolioAppConfig };
export { resumeAppConfig };
export { systemInfoAppConfig };
export { calculatorAppConfig };
export { notesAppConfig };
export { clockAppConfig };
export { editorAppConfig };
export { filesAppConfig };
export { settingsAppConfig };
