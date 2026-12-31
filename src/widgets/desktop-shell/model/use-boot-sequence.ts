"use client";

import { useEffect } from "react";
import { useReducedMotion } from "framer-motion";
import { useOSStore } from "@/processes";
import { startLinux, useLinuxStatus, type LinuxStatus } from "@/processes/os/model/linux";
import { runMigrations } from "@/processes/os/model/files/migrations";
import { BOOT_PHASE_DURATIONS, BOOT_SESSION_KEY } from "./desktop-shell.constants";
import type { OSBootPhase } from "@/processes";

/** How much of the progress bar PortOS's own loading takes. */
const SYSTEM_SHARE = 15;

export function useBootSequence(
  bootPhase: OSBootPhase,
  setBootPhase: (phase: OSBootPhase) => void,
  setBootProgress: (progress: number) => void,
  addBootMessage: (message: string) => void,
  completeBoot: () => void,
  hydrateFileSystem: () => Promise<void>,
  hydrateSettings: () => Promise<void>,
  /** Off on phones: Linux is large, so it starts when an app first needs it. */
  startsLinux = true,
): void {
  const shouldReduceMotion = useReducedMotion();

  // ── Boot sequence state machine ──────────────────────────────────────────────
  useEffect(() => {
    if (bootPhase !== "off") {
      return undefined;
    }

    // Check sessionStorage for same-session revisit (auto-skip)
    if (typeof window !== "undefined" && sessionStorage.getItem(BOOT_SESSION_KEY)) {
      // Fast boot: skip cinematic sequence, still hydrate data
      const fastBootHydration = hydrateFileSystem()
        .then(() => runMigrations())
        .catch((err) => {
          console.error("Boot hydration failed:", err);
          useOSStore.getState().pushNotification({
            title: "System",
            body: "Failed to restore file system. Some data may be unavailable.",
            level: "warning",
            appId: "system",
          });
        });

      if (startsLinux) {
        void fastBootHydration.then(startLinux);
      }

      const settingsPromise = hydrateSettings().catch((err) => {
        console.error("Settings hydration failed:", err);
        useOSStore.getState().pushNotification({
          title: "System",
          body: "Failed to load settings. Using defaults.",
          level: "warning",
          appId: "system",
        });
      });

      void settingsPromise;

      setBootProgress(100);
      addBootMessage("System ready");
      completeBoot();
      return undefined;
    }

    // Start the cinematic boot: power-on phase
    setBootPhase("power-on");
    return undefined;
  }, [bootPhase, setBootPhase, setBootProgress, addBootMessage, completeBoot, hydrateFileSystem, hydrateSettings, startsLinux]);

  useEffect(() => {
    if (bootPhase !== "power-on") {
      return undefined;
    }

    const duration = shouldReduceMotion ? 100 : BOOT_PHASE_DURATIONS["power-on"];
    const timer = window.setTimeout(() => {
      setBootPhase("logo");
    }, duration);

    return () => window.clearTimeout(timer);
  }, [bootPhase, setBootPhase, shouldReduceMotion]);

  useEffect(() => {
    if (bootPhase !== "logo") {
      return undefined;
    }

    // Start hydration in parallel with logo animation
    const hydrationPromise = hydrateFileSystem()
      .then(() => runMigrations())
      .catch((err) => {
        console.error("Boot hydration failed:", err);
        useOSStore.getState().pushNotification({
          title: "System",
          body: "Failed to restore file system. Some data may be unavailable.",
          level: "warning",
          appId: "system",
        });
      });

    const settingsPromise = hydrateSettings().catch((err) => {
      console.error("Settings hydration failed:", err);
      useOSStore.getState().pushNotification({
        title: "System",
        body: "Failed to load settings. Using defaults.",
        level: "warning",
        appId: "system",
      });
    });

    addBootMessage("Loading your files and settings");

    const duration = shouldReduceMotion ? 200 : BOOT_PHASE_DURATIONS.logo;
    const timer = window.setTimeout(async () => {
      // Wait for hydration to complete before moving to init
      await Promise.all([hydrationPromise, settingsPromise]);
      addBootMessage(`Loaded ${Object.keys(useOSStore.getState().appMap).length} apps`);
      if (!startsLinux) {
        setBootProgress(100);
        setBootPhase("reveal");
        return;
      }

      setBootProgress(SYSTEM_SHARE);
      startLinux();
      setBootPhase("init");
    }, duration);

    return () => window.clearTimeout(timer);
  }, [
    bootPhase,
    setBootPhase,
    setBootProgress,
    addBootMessage,
    hydrateFileSystem,
    hydrateSettings,
    shouldReduceMotion,
    startsLinux,
  ]);

  // The rest of the bar follows Linux, which is the slow part.
  useEffect(() => {
    if (bootPhase !== "init") {
      return undefined;
    }

    const follow = ({ phase, progress }: LinuxStatus) => {
      setBootProgress(Math.round(SYSTEM_SHARE + (progress * (100 - SYSTEM_SHARE)) / 100));

      if (phase === "ready" || phase === "failed") {
        setBootPhase("reveal");
      }

      if (phase === "failed") {
        useOSStore.getState().pushNotification({
          title: "System",
          body: "Linux couldn't start. Terminal's PortOS side still works.",
          level: "warning",
          appId: "system",
        });
      }
    };
    const unsubscribe = useLinuxStatus.subscribe(follow);

    follow(useLinuxStatus.getState());

    return unsubscribe;
  }, [bootPhase, setBootPhase, setBootProgress]);

  useEffect(() => {
    if (bootPhase !== "reveal") {
      return undefined;
    }

    const duration = shouldReduceMotion ? 200 : BOOT_PHASE_DURATIONS.reveal;
    const timer = window.setTimeout(() => {
      // Mark session as booted for auto-skip on revisit
      if (typeof window !== "undefined") {
        sessionStorage.setItem(BOOT_SESSION_KEY, "1");
      }
      completeBoot();
    }, duration);

    return () => window.clearTimeout(timer);
  }, [bootPhase, completeBoot, shouldReduceMotion]);
}
