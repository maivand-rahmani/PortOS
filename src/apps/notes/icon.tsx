import type { SVGProps } from "react";

export default function NotesIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="notes-bg" x1="12" y1="1" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f1f1ee" />
        </linearGradient>
        <radialGradient id="notes-glow" cx="8" cy="7" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id="notes-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="0.4" stdDeviation="0.5" floodColor="#000000" floodOpacity="0.3" />
        </filter>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#notes-bg)" filter="url(#notes-shadow)" />
      <path d="M1 6.2C1 3.3 3.3 1 6.2 1h11.6C20.7 1 23 3.3 23 6.2v1.6H1z" fill="#ffd33d" />
      <path d="M4.5 11.5h15M4.5 14.8h15M4.5 18.1h10" stroke="#b9b9b4" strokeWidth="0.9" strokeLinecap="round" />
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#notes-glow)" />
      <rect x="1.15" y="1.15" width="21.7" height="21.7" rx="5.05" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.3" />
    </svg>
  );
}
