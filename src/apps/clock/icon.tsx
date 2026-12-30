import type { SVGProps } from "react";

export default function ClockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="clock-bg" x1="12" y1="1" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3a3a3c" />
          <stop offset="100%" stopColor="#111113" />
        </linearGradient>
        <radialGradient id="clock-glow" cx="8" cy="7" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id="clock-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="0.4" stdDeviation="0.5" floodColor="#000000" floodOpacity="0.3" />
        </filter>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#clock-bg)" filter="url(#clock-shadow)" />
      <circle cx="12" cy="12" r="9.4" fill="#ffffff" />
      <path d="M12.00 4.40L12.00 3.40" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M15.80 5.42L16.30 4.55" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M18.58 8.20L19.45 7.70" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M19.60 12.00L20.60 12.00" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M18.58 15.80L19.45 16.30" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M15.80 18.58L16.30 19.45" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M12.00 19.60L12.00 20.60" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M8.20 18.58L7.70 19.45" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M5.42 15.80L4.55 16.30" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M4.40 12.00L3.40 12.00" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M5.42 8.20L4.55 7.70" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M8.20 5.42L7.70 4.55" stroke="#1c1c1e" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M12 12L8.6 9.4" stroke="#1c1c1e" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M12 12l4.6-4.8" stroke="#1c1c1e" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M12 13.8V4.8" stroke="#ff9f0a" strokeWidth="0.45" strokeLinecap="round" />
      <circle cx="12" cy="12" r="0.8" fill="#ff9f0a" />
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#clock-glow)" />
      <rect x="1.15" y="1.15" width="21.7" height="21.7" rx="5.05" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.3" />
    </svg>
  );
}
