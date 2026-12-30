import type { AppConfig } from "@/entities/app";

import { calculatorAppConfig } from "./calculator";
import { clockAppConfig } from "./clock";
import { docsAppConfig } from "./docs";
import { editorAppConfig } from "./editor";
import { filesAppConfig } from "./files";
import { notesAppConfig } from "./notes";
import { settingsAppConfig } from "./settings";
import { systemInfoAppConfig } from "./system-info";
import { terminalAppConfig } from "./terminal";

export const installedApps: AppConfig[] = [
  terminalAppConfig,
  docsAppConfig,
  systemInfoAppConfig,
  calculatorAppConfig,
  notesAppConfig,
  clockAppConfig,
  editorAppConfig,
  filesAppConfig,
  settingsAppConfig,
];

export { terminalAppConfig };
export { docsAppConfig };
export { systemInfoAppConfig };
export { calculatorAppConfig };
export { notesAppConfig };
export { clockAppConfig };
export { editorAppConfig };
export { filesAppConfig };
export { settingsAppConfig };
