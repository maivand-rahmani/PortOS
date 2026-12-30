"use client";

import { motion, useReducedMotion } from "framer-motion";

import type { OSBootPhase } from "@/processes";

import { BootDetails } from "./boot-details";
import { BootLogo } from "./boot-logo";

type BootOverlayProps = {
  phase: Exclude<OSBootPhase, "ready">;
  progress: number;
};

export function BootOverlay({ phase, progress }: BootOverlayProps) {
  const shouldReduceMotion = useReducedMotion();
  const showLogo = phase !== "off" && phase !== "power-on";

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: shouldReduceMotion ? 0.15 : 0.5 } }}
      className="absolute inset-0 z-[900] flex flex-col items-center justify-center bg-black"
    >
      {showLogo ? <BootLogo /> : null}
      <div
        role="progressbar"
        aria-label="Starting PortOS"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className={`mt-12 h-[5px] w-52 overflow-hidden rounded-full bg-white/20 ${showLogo ? "" : "invisible"}`}
      >
        <div
          className="h-full rounded-full bg-white transition-[width] duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      {showLogo ? <BootDetails /> : null}
    </motion.div>
  );
}
