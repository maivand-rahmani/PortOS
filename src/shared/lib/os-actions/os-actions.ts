import { useOSStore } from "@/processes";
import { dispatchClockFocusRequest, type ClockFocusRequest } from "../os-events/clock-os-events";
import { dispatchNotesExternalRequest, type NotesExternalRequestDetail } from "../os-events/notes-os-events";
import { dispatchSystemInfoExternalRequest, type SystemInfoExternalRequestDetail } from "../os-events/system-info-os-events";

export async function openAppById(appId: string) {
  return useOSStore.getState().activateApp(appId);
}

export async function focusOrOpenAppById(appId: string) {
  return useOSStore.getState().activateApp(appId);
}

export function closeWindowById(windowId: string) {
  useOSStore.getState().closeWindow(windowId);
}

export function minimizeWindowById(windowId: string) {
  useOSStore.getState().minimizeWindow(windowId);
}

export function terminateProcessById(processId: string) {
  useOSStore.getState().terminateProcess(processId);
}

export function focusWindowById(windowId: string) {
  useOSStore.getState().focusWindow(windowId);
}

export function restoreWindowById(windowId: string) {
  useOSStore.getState().restoreWindow(windowId);
}

export function maximizeWindowById(windowId: string) {
  const state = useOSStore.getState();
  const bounds = {
    width: window.innerWidth,
    height: window.innerHeight,
  };

  state.toggleWindowFullscreen(windowId, bounds);
}

export async function openFolderInFiles(nodeId: string) {
  return useOSStore.getState().openNode(nodeId);
}

export async function openClockWithFocus(detail: ClockFocusRequest) {
  const windowId = await useOSStore.getState().activateApp("clock");

  if (windowId) {
    dispatchClockFocusRequest({
      ...detail,
      targetWindowId: windowId,
    });
  }

  return windowId;
}

export async function openNotesWithRequest(detail: NotesExternalRequestDetail) {
  const windowId = await useOSStore.getState().activateApp("notes");

  if (windowId) {
    dispatchNotesExternalRequest({
      ...detail,
      targetWindowId: windowId,
    });
  }

  return windowId;
}

export async function openSystemInfoWithRequest(detail: SystemInfoExternalRequestDetail) {
  const windowId = await useOSStore.getState().activateApp("system-info");

  if (windowId) {
    dispatchSystemInfoExternalRequest({
      ...detail,
      targetWindowId: windowId,
    });
  }

  return windowId;
}

export function getRuntimeSnapshot() {
  const state = useOSStore.getState();

  return {
    apps: state.apps,
    processes: state.processes,
    windows: state.windows,
    activeWindowId: state.activeWindowId,
    bootPhase: state.bootPhase,
    bootProgress: state.bootProgress,
  };
}
