/** The app contract is the published SDK's; PortOS's own commands see the whole file service. */
import type { AppConfig as SdkAppConfig, LoadedAppModule } from "@portos/sdk";

import type { AppCommand } from "./command";

export type { AppComponentProps, AppIcon, AppWindowConfig, LoadedAppModule } from "@portos/sdk";

export type AppConfig = SdkAppConfig<AppCommand>;
export type AppConfigMap = Record<string, AppConfig>;
export type LoadedAppMap = Record<string, LoadedAppModule["component"]>;
