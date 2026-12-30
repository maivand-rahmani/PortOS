import { create } from "zustand";

export type LinuxPhase = "off" | "starting" | "ready" | "failed";

export type LinuxStatus = {
  phase: LinuxPhase;
  /** What is happening now, in words. */
  step: string;
  progress: number;
  /** The last lines the kernel printed while starting. */
  log: string[];
  /** Files the last sync couldn't copy. */
  issues: string[];
};

export const useLinuxStatus = create<LinuxStatus>(() => ({
  phase: "off",
  step: "",
  progress: 0,
  log: [],
  issues: [],
}));
