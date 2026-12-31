"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";

import { SpotlightOverlay } from "@/features/spotlight-search";
import { useOSStore } from "@/processes";
import { useIsImmersive } from "@/processes/os/model/immersive";
import { GlassSettingsContext } from "@/shared/ui/glass";
import {
  BootOverlay,
  DesktopWallpaper,
  NotificationShell,
  useBootSequence,
  useGlassPreferences,
  useLaunchLink,
  useLongPress,
  useNotificationCenter,
  useSessionPersistence,
  useSystemEvents,
} from "@/widgets/desktop-shell";

import { usePhoneNavigation } from "../model/use-phone-navigation";
import { useViewport } from "../model/use-viewport";
import { AppScreens } from "./app-screens";
import { AppSwitcher } from "./app-switcher";
import { HomeScreen } from "./home-screen";
import { NavBar } from "./nav-bar";
import { StatusBar } from "./status-bar";

/** Saved windows need bounds to be restored into; a phone shows each one full screen. */
function screenBounds() {
  return {
    width: window.innerWidth,
    height: window.innerHeight,
    insetTop: 0,
    insetRight: 0,
    insetBottom: 0,
    insetLeft: 0,
  };
}

export function PhoneShell() {
  const [bounds] = useState(screenBounds);
  const bootPhase = useOSStore((state) => state.bootPhase);
  const bootProgress = useOSStore((state) => state.bootProgress);
  const appMap = useOSStore((state) => state.appMap);
  const hydrateDesktopState = useOSStore((state) => state.hydrateDesktopState);
  const store = useOSStore.getState;
  const isBooting = bootPhase !== "ready";

  useBootSequence(
    bootPhase,
    useOSStore((state) => state.setBootPhase),
    useOSStore((state) => state.setBootProgress),
    useOSStore((state) => state.addBootMessage),
    useOSStore((state) => state.completeBoot),
    useOSStore((state) => state.hydrateFileSystem),
    useOSStore((state) => state.hydrateSettings),
    false,
  );
  useSessionPersistence(bounds);
  useSystemEvents();
  useLaunchLink();
  useLongPress();

  const navigation = usePhoneNavigation();
  const notificationCenter = useNotificationCenter();
  const glass = useGlassPreferences();
  const viewport = useViewport();
  const [isSpotlightOpen, setSpotlightOpen] = useState(false);
  const overApp = navigation.visibleId !== null;
  // The app on screen may ask for all of it.
  const immersive = useIsImmersive(navigation.visibleId) && !navigation.isSwitcherOpen;

  useEffect(() => {
    if (!isBooting) {
      void hydrateDesktopState();
    }
  }, [isBooting, hydrateDesktopState]);

  // Lets shared controls and portals drop what only a desktop window needs.
  useEffect(() => {
    document.documentElement.dataset.shell = "phone";

    return () => {
      delete document.documentElement.dataset.shell;
    };
  }, []);

  const openSearch = () => {
    navigation.closeSwitcher();
    setSpotlightOpen(true);
  };

  return (
    <GlassSettingsContext value={glass}>
      <div
        className="fixed inset-x-0 top-0 flex h-dvh flex-col overflow-clip text-mac-label"
        style={viewport ? { top: viewport.top, height: viewport.height } : undefined}
      >
        <DesktopWallpaper />
        {immersive ? null : (
          <StatusBar
            overApp={overApp}
            unreadCount={notificationCenter.unreadCount}
            onOpenNotifications={notificationCenter.toggle}
          />
        )}
        <main className="relative min-h-0 flex-1">
          {isBooting ? null : (
            <div className="h-full" inert={overApp}>
              <HomeScreen onSearch={openSearch} />
            </div>
          )}
          <AppScreens visibleId={navigation.visibleId} immersive={immersive} />
          {navigation.isSwitcherOpen ? <AppSwitcher onClose={navigation.closeSwitcher} /> : null}
        </main>
        {/* The keyboard needs the room, and has its own way to close. */}
        {viewport?.keyboard || immersive ? null : (
          <NavBar
            overApp={overApp}
            onHome={navigation.goHome}
            onSwitcher={navigation.openSwitcher}
            onSearch={openSearch}
          />
        )}

        <AnimatePresence>
          {isBooting ? <BootOverlay phase={bootPhase} progress={bootProgress} /> : null}
        </AnimatePresence>
        <SpotlightOverlay
          isOpen={isSpotlightOpen}
          onClose={() => setSpotlightOpen(false)}
          onOpenApp={(appId) => void store().activateApp(appId)}
          onFocusWindow={(windowId) => store().focusWindow(windowId)}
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
