import { defineApp } from "@portos/sdk";
import type { SVGProps } from "react";

function Icon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#0f766e" />
      <path d="M7 8h10M7 12h10M7 16h6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default defineApp({
  id: "scratchpad",
  name: "Scratchpad",
  description: "One page of text, saved in Documents.",
  icon: Icon,
  tint: "#0f766e",
  window: { width: 520, height: 420, minWidth: 320, minHeight: 280, chrome: "unified" },
  load: async () => ({ component: (await import("./scratchpad")).Scratchpad }),
});
