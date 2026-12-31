/** Connects installed app packages to this PortOS. A missing or mistyped part fails the type check. */
import { connectHost } from "@portos/sdk";

import * as ui from "@/shared/ui/mac";

import { files } from "./files";
import { useDevice } from "./device";
import { notify } from "./system";
import {
  addWindowCleanup,
  closeWindow,
  openApp,
  openAppWith,
  openNode,
  useAppRequest,
  useBackHandler,
  useCloseGuard,
  useIsActiveWindow,
  useUnsavedWork,
  useWindowState,
} from "./windows";

export function connectApps() {
  connectHost({
    files,
    useDevice,
    useWindowState,
    useAppRequest,
    useIsActiveWindow,
    useUnsavedWork,
    useCloseGuard,
    useBackHandler,
    addWindowCleanup,
    closeWindow,
    openApp,
    openAppWith,
    openNode,
    notify,
    ui: ui as Parameters<typeof connectHost>[0]["ui"],
  });
}
