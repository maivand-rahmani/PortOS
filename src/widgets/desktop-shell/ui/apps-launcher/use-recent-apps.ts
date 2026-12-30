import { useEffect, useState } from "react";

import { useOSStore } from "@/processes";

const STORAGE_KEY = "portos-recent-apps";
const LIMIT = 6;

function readRecentApps(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");

    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Ids of the apps that were in front most recently, newest first. */
export function useRecentApps() {
  const activeAppId = useOSStore(
    (state) => state.windows.find((entry) => entry.id === state.activeWindowId)?.appId,
  );
  const [recent, setRecent] = useState<string[]>(() =>
    typeof window === "undefined" ? [] : readRecentApps(),
  );

  if (activeAppId && recent[0] !== activeAppId) {
    setRecent([activeAppId, ...recent.filter((id) => id !== activeAppId)].slice(0, LIMIT));
  }

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recent));
  }, [recent]);

  return recent;
}
