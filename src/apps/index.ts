import type { AppConfig } from "@/entities/app";

import { appConfigs } from "./registry.generated";

/** Every app folder, in Dock order. */
export const installedApps: AppConfig[] = [...appConfigs].sort(
  (left, right) => (left.order ?? Infinity) - (right.order ?? Infinity) || left.name.localeCompare(right.name),
);
