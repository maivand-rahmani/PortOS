"use client";

import { useSyncExternalStore } from "react";

export type Device = {
  /** A phone-sized screen: PortOS shows one full-screen app at a time. */
  isPhone: boolean;
  /** The main pointer is a finger. */
  isTouch: boolean;
};

const PHONE = "(max-width: 700px), (pointer: coarse) and (max-height: 500px)";
const TOUCH = "(pointer: coarse)";

let current: Device | null = null;

/** Read once per load: swapping shells under running apps would restart them. */
export function readDevice(): Device {
  current ??= {
    isPhone: window.matchMedia(PHONE).matches,
    isTouch: window.matchMedia(TOUCH).matches,
  };

  return current;
}

const subscribe = () => () => {};

/** `null` only while the server renders the page. */
export const useDeviceIfKnown = () => useSyncExternalStore<Device | null>(subscribe, readDevice, () => null);

const DESKTOP: Device = { isPhone: false, isTouch: false };

export const useDevice = (): Device => useDeviceIfKnown() ?? DESKTOP;
