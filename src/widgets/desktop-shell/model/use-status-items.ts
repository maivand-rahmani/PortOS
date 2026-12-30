"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type BatteryManager = EventTarget & { level: number; charging: boolean };

function subscribeToConnectivity(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);

  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function useIsOnline() {
  return useSyncExternalStore(
    subscribeToConnectivity,
    () => navigator.onLine,
    () => true,
  );
}

/** The device battery, or null where the browser does not report one. */
export function useBattery() {
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);

  useEffect(() => {
    const getBattery = (navigator as Navigator & { getBattery?: () => Promise<BatteryManager> })
      .getBattery;
    let manager: BatteryManager | null = null;
    let cancelled = false;
    const update = () => {
      if (manager) {
        setBattery({ level: manager.level, charging: manager.charging });
      }
    };

    void getBattery?.call(navigator).then((result) => {
      if (cancelled) {
        return;
      }

      manager = result;
      manager.addEventListener("levelchange", update);
      manager.addEventListener("chargingchange", update);
      update();
    });

    return () => {
      cancelled = true;
      manager?.removeEventListener("levelchange", update);
      manager?.removeEventListener("chargingchange", update);
    };
  }, []);

  return battery;
}

export function useMenuClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    const frameId = window.requestAnimationFrame(update);
    const intervalId = window.setInterval(update, 5000);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearInterval(intervalId);
    };
  }, []);

  if (!now) {
    return "";
  }

  const date = now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  return `${date.replace(",", "")}  ${time}`;
}
