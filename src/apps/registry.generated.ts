// Written by scripts/app-registry.ts from the folders in src/apps. Do not edit.
import type { AppConfig } from "@/entities/app";

import { beamAppConfig } from "./beam";
import { calculatorAppConfig } from "./calculator";
import { clockAppConfig } from "./clock";
import { docsAppConfig } from "./docs";
import { editorAppConfig } from "./editor";
import { filesAppConfig } from "./files";
import { notesAppConfig } from "./notes";
import { rewindAppConfig } from "./rewind";
import { settingsAppConfig } from "./settings";
import { systemInfoAppConfig } from "./system-info";
import { terminalAppConfig } from "./terminal";
import { watchTogetherAppConfig } from "./watch-together";

export const appConfigs: AppConfig[] = [
  beamAppConfig,
  calculatorAppConfig,
  clockAppConfig,
  docsAppConfig,
  editorAppConfig,
  filesAppConfig,
  notesAppConfig,
  rewindAppConfig,
  settingsAppConfig,
  systemInfoAppConfig,
  terminalAppConfig,
  watchTogetherAppConfig,
];
