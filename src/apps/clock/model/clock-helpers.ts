import type { ClockTimeZoneOption } from "./content";
import { buildPlannerInputValue } from "./time";
import { PERSISTED_FILE_PATHS } from "@/shared/lib";
import { files } from "@/processes/os/sdk";
import { readJsonAtPath, writeJsonAtPath } from "@/processes/os/model/files/path-files";

const CLOCK_STORAGE_EVENT = "portos:clock-storage-change";

type ClockPreferences = {
  favorites: string[];
  favoriteOrder: string[];
};

export type PlannerStatus = "ideal" | "early" | "late" | "overnight";

function normalizeClockPreferences(value: ClockPreferences | null): ClockPreferences {
  return {
    favorites: Array.isArray(value?.favorites) ? value.favorites : [],
    favoriteOrder: Array.isArray(value?.favoriteOrder) ? value.favoriteOrder : [],
  };
}

async function writeClockPreferences(preferences: ClockPreferences) {
  await writeJsonAtPath(PERSISTED_FILE_PATHS.clockPreferences, preferences);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CLOCK_STORAGE_EVENT));
  }
}

/** Returns null until the user has changed the list, so the defaults can be shown. */
export async function readSavedTimeZones() {
  const stored = await readJsonAtPath<ClockPreferences>(PERSISTED_FILE_PATHS.clockPreferences);

  if (!stored) {
    return null;
  }

  const { favorites, favoriteOrder } = normalizeClockPreferences(stored);
  const ordered = favoriteOrder.filter((timeZone) => favorites.includes(timeZone));

  return [...ordered, ...favorites.filter((timeZone) => !ordered.includes(timeZone))];
}

export async function saveTimeZones(timeZones: string[]) {
  await writeClockPreferences({ favorites: timeZones, favoriteOrder: timeZones });
}

export function subscribeToClockStorage(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener(CLOCK_STORAGE_EVENT, onStoreChange);
  const unsubscribeFs = files.subscribe((change) => {
    if (change.paths.includes(PERSISTED_FILE_PATHS.clockPreferences)) {
      onStoreChange();
    }
  });

  return () => {
    window.removeEventListener(CLOCK_STORAGE_EVENT, onStoreChange);
    unsubscribeFs();
  };
}

export function subscribeToBrowserTimeZone(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener("focus", onStoreChange);
  document.addEventListener("visibilitychange", onStoreChange);

  return () => {
    window.removeEventListener("focus", onStoreChange);
    document.removeEventListener("visibilitychange", onStoreChange);
  };
}

export function getBrowserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function formatPlannerTimeLabel(timeZone: string, timestamp: number, use24Hour: boolean) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: use24Hour ? "2-digit" : "numeric",
    minute: "2-digit",
    hour12: !use24Hour,
    timeZone,
  }).format(new Date(timestamp));
}

export function getPlannerStatus(hour: number): PlannerStatus {
  if (hour >= 9 && hour < 17) {
    return "ideal";
  }

  if (hour >= 7 && hour < 9) {
    return "early";
  }

  if (hour >= 17 && hour < 22) {
    return "late";
  }

  return "overnight";
}

export function getPlannerStatusLabel(status: PlannerStatus) {
  switch (status) {
    case "ideal":
      return "Workday";
    case "early":
      return "Early";
    case "late":
      return "Late";
    default:
      return "Overnight";
  }
}

export function buildPlannerSummary(
  cities: ClockTimeZoneOption[],
  plannerTimestamp: number,
  use24Hour: boolean,
  browserTimeZone: string,
  getCityHour: (timeZone: string, tick: number) => number,
) {
  const intro = `Clock planner for ${formatPlannerTimeLabel(browserTimeZone, plannerTimestamp, use24Hour)} (${browserTimeZone})`;
  const lines = cities.map((city) => {
    const hour = getCityHour(city.timeZone, plannerTimestamp);
    const status = getPlannerStatusLabel(getPlannerStatus(hour));
    const label = formatPlannerTimeLabel(city.timeZone, plannerTimestamp, use24Hour);

    return `${city.city}: ${label} · ${status}`;
  });

  return [intro, ...lines].join("\n");
}

export function createNowPlannerValue() {
  return buildPlannerInputValue(Date.now());
}
