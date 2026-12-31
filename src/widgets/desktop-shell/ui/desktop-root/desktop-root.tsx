"use client";

import { AnimatePresence, useReducedMotion } from "framer-motion";

import { useOSStore } from "@/processes";
import { GlassSettingsContext } from "@/shared/ui/glass";

import { useDefaultShortcuts } from "../../model/use-default-shortcuts";
import { useDesktopRename } from "../../model/use-desktop-rename";
import { useDesktopShell } from "../../model/use-desktop-shell";
import { useFileDrop } from "../../model/use-file-drop";
import { useGlassPreferences } from "../../model/use-glass-preferences";
import { useFullscreenChrome } from "../../model/use-fullscreen-chrome";
import { useKeyboardShortcuts } from "../../model/use-keyboard-shortcuts";
import { useLongPress } from "../../model/use-long-press";
import { useMenuBar } from "../../model/use-menu-bar";
import { useShellOverlays } from "../../model/use-shell-overlays";
import { DesktopContextMenu } from "../desktop-context-menu";
import { DesktopIconsShell } from "../desktop-icons-shell";
import { DesktopMarquee } from "../desktop-marquee";
import { DesktopRenameInput } from "../desktop-rename-input";
import { DesktopWallpaper } from "../desktop-wallpaper";
import { DockMenu } from "../dock-menu";
import { DockShell } from "../dock-shell";
import { FileDropOverlay } from "../file-drop-overlay/file-drop-overlay";
import { MenuBar } from "../menu-bar";
import { NotificationShell } from "../notification-shell";
import { OverlayShell } from "../overlay-shell";
import { SnapGuideOverlay } from "../snap-guide-overlay/snap-guide-overlay";
import { WorkspaceTrack } from "../workspace-track/workspace-track";

/** Lays out the desktop layers. Behavior lives in the hooks under `model/`. */
export function DesktopShell() {
  const { containerRef, ...shell } = useDesktopShell();
  const { desktop, dock, workspace, contextMenu, bootPhase } = shell;
  const isBooting = bootPhase !== "ready";
  const shouldReduceMotion = useReducedMotion() ?? false;

  const closeTransientUi = () => {
    dock.closeMenu();
    contextMenu.closeContextMenu();
    desktop.clearSelection();
  };

  const overlays = useShellOverlays({
    isBooting,
    dockApps: dock.dockApps,
    currentWorkspaceId: workspace.currentWorkspaceId,
    workspaces: workspace.workspaceRenderItems,
    openApp: dock.openApp,
    closeTransientUi,
  });
  const { notificationCenter, missionControl, switcher } = overlays;
  const menus = useMenuBar({
    desktopBounds: shell.desktopBounds,
    onOpenMissionControl: missionControl.openMissionControl,
  });
  const rename = useDesktopRename(desktop.items, isBooting);
  const fileDrop = useFileDrop(workspace.visibleWindows);
  const chrome = useFullscreenChrome(workspace.isFullscreenWorkspace, notificationCenter.isOpen);
  const bootProgress = useOSStore((state) => state.bootProgress);
  const dockAutohide = useOSStore((state) => state.osSettings.dockAutohide);
  const apps = useOSStore((state) => state.apps);
  const appMap = useOSStore((state) => state.appMap);
  const windowSnapZone = useOSStore((state) => state.windowSnapZone);
  const store = useOSStore.getState;

  const glass = useGlassPreferences();

  useKeyboardShortcuts();
  useLongPress();
  useDefaultShortcuts({ allItemIds: desktop.allItemIds });

  const isDesktopSurface = (target: EventTarget) =>
    !(target as HTMLElement).closest("button, article, [role='menu']");

  return (
    <GlassSettingsContext value={glass}>
      <div
        ref={containerRef}
        className="relative h-screen overflow-clip text-mac-label"
        onPointerDown={(event) => {
          if (!isDesktopSurface(event.target)) {
            return;
          }

          dock.closeMenu();
          contextMenu.closeContextMenu();

          const rect = containerRef.current?.getBoundingClientRect();
          shell.beginMarquee(
            { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) },
            event.metaKey,
          );
        }}
        onContextMenu={(event) => {
          if (isDesktopSurface(event.target)) {
            event.preventDefault();
            contextMenu.openDesktopContextMenu({ x: event.clientX, y: event.clientY }, { kind: "desktop" });
          }
        }}
      >
        <DesktopWallpaper />

        {isBooting ? null : (
          <MenuBar
            menus={menus}
            visible={chrome.showMenuBar}
            unreadCount={notificationCenter.unreadCount}
            onOpenSpotlight={overlays.openSpotlight}
            onOpenSettings={() => dock.openApp("settings")}
            onToggleNotifications={notificationCenter.toggle}
          />
        )}

        <main className="relative h-full w-full">
          <div className="pointer-events-none absolute inset-0 z-10">
            <DesktopIconsShell
              showDesktopChrome={!workspace.isFullscreenWorkspace}
              isBooting={isBooting}
              items={desktop.items}
              selectedItemIds={desktop.selections}
              dropTargetFolderId={desktop.dropTargetFolderId}
              shouldReduceMotion={shouldReduceMotion}
              onSelectItem={desktop.onItemClick}
              onOpenItem={desktop.openItem}
              onBeginDesktopIconDrag={desktop.beginIconDrag}
              onRenameItem={rename.startRename}
              onContextMenuItem={(itemId, event) => {
                const desktopItem = desktop.items.find((item) => `fs:${item.node.id}` === itemId);

                if (desktopItem) {
                  contextMenu.openDesktopContextMenu(
                    { x: event.clientX, y: event.clientY },
                    { kind: "desktop-item", desktopItem },
                  );
                }
              }}
            />
          </div>

          <DesktopMarquee state={shell.marqueeState} />
          <WorkspaceTrack shell={shell} />

          <div className="pointer-events-none absolute inset-0 z-30">
            <SnapGuideOverlay zone={windowSnapZone} bounds={shell.desktopBounds} />
            <FileDropOverlay
              fileDragNodeId={fileDrop.fileDragNodeId}
              fileDropTarget={fileDrop.fileDropTarget}
              windows={workspace.visibleWindows}
            />

            <AnimatePresence>
              {dock.menu ? <DockMenu menu={dock.menu} onAction={dock.runMenuAction} /> : null}
              {contextMenu.contextMenuState.isOpen ? (
                <DesktopContextMenu
                  state={contextMenu.contextMenuState}
                  onAction={contextMenu.runContextMenuAction}
                  onClose={contextMenu.closeContextMenu}
                  currentSort={contextMenu.desktopSort}
                  currentViewMode={contextMenu.desktopViewMode}
                />
              ) : null}
              {rename.renameState && rename.position ? (
                <DesktopRenameInput
                  itemId={rename.renameState.itemId}
                  currentName={rename.renameState.currentName}
                  position={rename.position}
                  siblingNames={rename.siblingNames}
                  onCommit={rename.commit}
                  onCancel={rename.cancel}
                />
              ) : null}
            </AnimatePresence>
          </div>
        </main>

        <DockShell
          isBooting={isBooting}
          showDock={chrome.showDock}
          dockApps={dock.dockApps}
          minimizedWindows={dock.minimizedWindows}
          apps={apps}
          dockAutohide={dockAutohide}
          isFullscreenWorkspace={workspace.isFullscreenWorkspace}
          shouldReduceMotion={shouldReduceMotion}
          onActivateApp={dock.openApp}
          onOpenMenu={dock.openMenu}
          onRestoreWindow={(windowId) => store().restoreWindow(windowId)}
        />

        <OverlayShell
          isBooting={isBooting}
          bootPhase={bootPhase as Exclude<typeof bootPhase, "ready">}
          bootProgress={bootProgress}
          isAppSwitcherOpen={switcher.isOpen}
          switcherApps={switcher.switcherApps}
          selectedSwitcherAppId={switcher.selectedAppId}
          isMissionControlOpen={missionControl.isOpen}
          workspaceRenderItems={workspace.workspaceRenderItems}
          highlightedWorkspaceId={missionControl.highlightedWorkspaceId}
          selectedWindowId={missionControl.selectedWindowId}
          isSpotlightOpen={overlays.isSpotlightOpen}
          onCloseMissionControl={missionControl.closeMissionControl}
          onHighlightWorkspace={missionControl.highlightWorkspace}
          onCommitWorkspace={missionControl.commitWorkspace}
          onSelectWindow={missionControl.commitWindow}
          onCreateDesktop={() => store().createDesktop()}
          onCloseSpace={(id) => store().closeFullscreenSpace(id)}
          onPreviewSwitcherApp={switcher.previewApp}
          onActivateSelectedApp={switcher.activateSelectedApp}
          onCloseSpotlight={overlays.closeSpotlight}
          onOpenApp={dock.openApp}
          onFocusWindow={(id) => store().focusWindow(id)}
          onRunShortcut={(shortcutId, options) =>
            overlays.runSystemShortcut(shortcutId, { ignoreSurfaceState: options?.ignoreSurfaceState })
          }
        />

        <NotificationShell
          isBooting={isBooting}
          activeToasts={notificationCenter.activeToasts}
          notifications={notificationCenter.notifications}
          unreadNotificationCount={notificationCenter.unreadCount}
          appMap={appMap}
          isNotificationCenterOpen={notificationCenter.isOpen}
          onDismissToast={(id) => store().dismissToast(id)}
          onOpenCenter={notificationCenter.open}
          onCloseCenter={notificationCenter.close}
          onMarkRead={(id) => store().markNotificationRead(id)}
          onMarkAllRead={() => store().markAllNotificationsRead()}
          onRemove={(id) => store().removeNotification(id)}
          onClearAll={() => store().clearAllNotifications()}
        />
      </div>
    </GlassSettingsContext>
  );
}
