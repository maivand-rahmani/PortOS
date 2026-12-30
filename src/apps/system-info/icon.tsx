import type { SVGProps } from "react";

export default function SystemInfoIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="system-info-bg" x1="12" y1="1" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4a4a4e" />
          <stop offset="100%" stopColor="#161618" />
        </linearGradient>
        <radialGradient id="system-info-glow" cx="8" cy="7" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id="system-info-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="0.4" stdDeviation="0.5" floodColor="#000000" floodOpacity="0.3" />
        </filter>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#system-info-bg)" filter="url(#system-info-shadow)" />
      <rect x="3.6" y="4.6" width="16.8" height="14.8" rx="2" fill="#0b0b0c" />
      <path d="M3.6 9.5h16.8M3.6 14.5h16.8M9.2 4.6v14.8M14.8 4.6v14.8" stroke="#2c2c2e" strokeWidth="0.4" />
      <path d="M4.6 13.5h3l1.6-5 2.8 8 2.2-6 1.2 3h4" stroke="#30d158" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#system-info-glow)" />
      <rect x="1.15" y="1.15" width="21.7" height="21.7" rx="5.05" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.3" />
    </svg>
  );
}
