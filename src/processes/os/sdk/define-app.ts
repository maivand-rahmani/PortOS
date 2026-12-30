/**
 * How an app joins PortOS. The runtime registers only configs made here, so an app that
 * skips it fails at boot instead of running outside the rules.
 */
import type { AppConfig } from "@/entities/app";

const DEFINED = new WeakSet<AppConfig>();

export function defineApp(config: AppConfig): AppConfig {
  if (!/^[a-z][a-z0-9-]*$/.test(config.id)) {
    throw new Error(`App id "${config.id}" must be lower-case letters, digits and dashes.`);
  }

  if (!config.name.trim() || !config.icon || typeof config.load !== "function") {
    throw new Error(`App "${config.id}" needs a name, an icon and a load function.`);
  }

  const app = Object.freeze({ ...config });

  DEFINED.add(app);

  return app;
}

export function isDefinedApp(app: AppConfig) {
  return DEFINED.has(app);
}
