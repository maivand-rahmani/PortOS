/** `defineApp` lives in the published SDK, so that apps from anywhere are made the same way. */
import { defineApp as define } from "@portos/sdk";

import type { AppCommand } from "@/entities/command";

export const defineApp = define<AppCommand>;
export { isDefinedApp } from "@portos/sdk";
