import type { SVGProps } from "react";

export default function CalculatorIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="calculator-bg" x1="12" y1="1" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5a5a5e" />
          <stop offset="100%" stopColor="#1c1c1e" />
        </linearGradient>
        <radialGradient id="calculator-glow" cx="8" cy="7" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id="calculator-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="0.4" stdDeviation="0.5" floodColor="#000000" floodOpacity="0.3" />
        </filter>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#calculator-bg)" filter="url(#calculator-shadow)" />
      <rect x="5.2" y="3.8" width="13.6" height="4.2" rx="1.2" fill="#d1d1d6" />
      <circle cx="6.6" cy="10.799999999999999" r="1.45" fill="#a5a5aa" />
      <circle cx="10.2" cy="10.799999999999999" r="1.45" fill="#a5a5aa" />
      <circle cx="13.8" cy="10.799999999999999" r="1.45" fill="#a5a5aa" />
      <circle cx="17.4" cy="10.799999999999999" r="1.45" fill="#ff9f0a" />
      <circle cx="6.6" cy="14.6" r="1.45" fill="#636366" />
      <circle cx="10.2" cy="14.6" r="1.45" fill="#636366" />
      <circle cx="13.8" cy="14.6" r="1.45" fill="#636366" />
      <circle cx="17.4" cy="14.6" r="1.45" fill="#ff9f0a" />
      <circle cx="6.6" cy="18.400000000000002" r="1.45" fill="#636366" />
      <circle cx="10.2" cy="18.400000000000002" r="1.45" fill="#636366" />
      <circle cx="13.8" cy="18.400000000000002" r="1.45" fill="#636366" />
      <circle cx="17.4" cy="18.400000000000002" r="1.45" fill="#ff9f0a" />
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#calculator-glow)" />
      <rect x="1.15" y="1.15" width="21.7" height="21.7" rx="5.05" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.3" />
    </svg>
  );
}
