/**
 * Everything Couch takes from the system it runs in. Nothing else here imports from
 * outside this folder, so moving the app to its own package means repointing this file.
 *
 * `index.ts` (the registration) takes `defineApp` straight from the SDK, so that the
 * registry doesn't load the whole app.
 */
export { readJsonAtPath, writeJsonAtPath } from "@/processes/os/sdk/files";
export { addWindowCleanup, useAppRequest, useBackHandler, useImmersive, useIsActiveWindow, useWindowState } from "@/processes/os/sdk/windows";
export { cn } from "@/shared/lib";
export { Button, IconButton, Segmented, Slider, Switch, Toolbar, ToolbarTitle } from "@/shared/ui/mac";
export type { AppComponentProps } from "@/entities/app";
export type { AppServer } from "@/entities/app-server";
