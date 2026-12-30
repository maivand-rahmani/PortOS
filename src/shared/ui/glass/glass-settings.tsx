"use client";

import { createContext, useContext } from "react";

export type GlassSettings = {
  /** 0 is clear, 1 is fully tinted. */
  amount: number;
  /** True when the user asked to reduce transparency. */
  disabled: boolean;
  /** Accent colour as a hex value; the glass cannot read CSS variables. */
  accent: string;
  dark: boolean;
};

const DEFAULTS: GlassSettings = { amount: 0.5, disabled: false, accent: "#0a84ff", dark: false };

/** The shell provides these, so that shared glass does not depend on the system store. */
export const GlassSettingsContext = createContext<GlassSettings>(DEFAULTS);

export const useGlassSettings = () => useContext(GlassSettingsContext);
