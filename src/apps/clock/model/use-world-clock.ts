import { useCallback, useEffect, useMemo, useState } from "react";

import { useOSStore } from "@/processes";
import {
  CLOCK_FOCUS_REQUEST_EVENT,
  type ClockFocusRequest,
  consumeClockFocusRequest,
} from "@/shared/lib/os-events/clock-os-events";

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

export function useWorldClock(windowId: string) {
  const fsHydrated = useOSStore((state) => state.fsHydrated);
  const [timeZones, setTimeZones] = useState<string[]>(defaultTimeZones);
  const [browserTimeZone, setBrowserTimeZone] = useState(getBrowserTimeZone);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [requested, setRequested] = useState<string | null>(null);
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
    const apply = (detail: ClockFocusRequest | null) => {
      if (!detail?.timeZone || (detail.targetWindowId && detail.targetWindowId !== windowId)) {
        return;
      }

      setRequested(detail.timeZone);
      setHighlighted(detail.highlight === false ? null : detail.timeZone);
      setQuery("");
    };
    const handle = (event: Event) => apply((event as CustomEvent<ClockFocusRequest>).detail);

    apply(consumeClockFocusRequest(windowId));
    window.addEventListener(CLOCK_FOCUS_REQUEST_EVENT, handle);

    return () => window.removeEventListener(CLOCK_FOCUS_REQUEST_EVENT, handle);
  }, [windowId]);

  useEffect(() => {
    if (!highlighted) {
      return;
    }

    const timeoutId = window.setTimeout(() => setHighlighted(null), 2400);

    return () => window.clearTimeout(timeoutId);
  }, [highlighted]);

  const cities = useMemo(() => {
    // A city asked for by another app is shown first, without being saved.
    const shown = requested && !timeZones.includes(requested) ? [requested, ...timeZones] : timeZones;

    return shown
      .map((timeZone) => clockOptions.find((option) => option.timeZone === timeZone))
      .filter((option): option is ClockTimeZoneOption => Boolean(option));
  }, [requested, timeZones]);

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
    if (requested === timeZone) {
      setRequested(null);
    }

    commit(timeZones.filter((item) => item !== timeZone));
  };

  return { cities, browserTimeZone, highlighted, query, setQuery, results, addCity, removeCity };
}
