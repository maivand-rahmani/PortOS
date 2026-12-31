/**
 * How an app joins PortOS. The system registers only configs made here, so an app that
 * skips it fails at boot instead of running outside the rules.
 */
import type { AppCommand, AppConfig } from "./types";

// On the global object: two copies of this package must still agree.
const holder = globalThis as { portosDefinedApps?: WeakSet<object> };
const DEFINED = (holder.portosDefinedApps ??= new WeakSet<object>());

export function defineApp<Command = AppCommand>(config: AppConfig<Command>): AppConfig<Command> {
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

export const isDefinedApp = (app: object) => DEFINED.has(app);
