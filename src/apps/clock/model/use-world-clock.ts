import { useCallback, useEffect, useMemo, useState } from "react";

import { useFileTree } from "@/processes/os/sdk";

import {
  getBrowserTimeZone,
  readSavedTimeZones,
  saveTimeZones,
  subscribeToBrowserTimeZone,
  subscribeToClockStorage,
} from "./clock-helpers";
import { getClockTimeZoneOptions, getDefaultClockTimeZones, type ClockTimeZoneOption } from "./content";

const clockOptions = getClockTimeZoneOptions();
const defaultTimeZones = getDefaultClockTimeZones(clockOptions).map((city) => city.timeZone);

export function useWorldClock() {
  const { ready: fsHydrated } = useFileTree();
  const [timeZones, setTimeZones] = useState<string[]>(defaultTimeZones);
  const [browserTimeZone, setBrowserTimeZone] = useState(getBrowserTimeZone);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => subscribeToBrowserTimeZone(() => setBrowserTimeZone(getBrowserTimeZone())), []);

  useEffect(() => {
    if (!fsHydrated) {
      return;
    }

    const load = () => {
      void readSavedTimeZones().then((saved) => setTimeZones(saved ?? defaultTimeZones));
    };

    load();

    return subscribeToClockStorage(load);
  }, [fsHydrated]);

  useEffect(() => {
    if (!highlighted) {
      return;
    }

    const timeoutId = window.setTimeout(() => setHighlighted(null), 2400);

    return () => window.clearTimeout(timeoutId);
  }, [highlighted]);

  const cities = useMemo(
    () =>
      timeZones
        .map((timeZone) => clockOptions.find((option) => option.timeZone === timeZone))
        .filter((option): option is ClockTimeZoneOption => Boolean(option)),
    [timeZones],
  );

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    if (!normalized) {
      return [];
    }

    return clockOptions
      .filter((option) => !timeZones.includes(option.timeZone) && option.searchLabel.includes(normalized))
      .slice(0, 8);
  }, [query, timeZones]);

  const commit = useCallback((next: string[]) => {
    setTimeZones(next);
    void saveTimeZones(next);
  }, []);

  const addCity = (timeZone: string) => {
    commit([...timeZones, timeZone]);
    setHighlighted(timeZone);
    setQuery("");
  };

  const removeCity = (timeZone: string) => {
    commit(timeZones.filter((item) => item !== timeZone));
  };

  return { cities, browserTimeZone, highlighted, query, setQuery, results, addCity, removeCity };
}
