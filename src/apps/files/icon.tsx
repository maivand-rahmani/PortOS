import type { SVGProps } from "react";

export default function FilesIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="files-bg" x1="12" y1="1" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f5f7fa" />
          <stop offset="100%" stopColor="#d5dbe4" />
        </linearGradient>
        <radialGradient id="files-glow" cx="8" cy="7" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id="files-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="0.4" stdDeviation="0.5" floodColor="#000000" floodOpacity="0.3" />
        </filter>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#files-bg)" filter="url(#files-shadow)" />
      <path d="M4 8.2c0-.9.7-1.6 1.6-1.6h3.6c.5 0 .9.2 1.2.6l.8 1h7.2c.9 0 1.6.7 1.6 1.6v.6H4z" fill="#2f9be8" />
      <rect x="4" y="9.4" width="16" height="9" rx="1.6" fill="#5ac1fa" />
      <path d="M4.8 10.2h14.4" stroke="#bfe6ff" strokeWidth="0.6" strokeLinecap="round" />
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#files-glow)" />
      <rect x="1.15" y="1.15" width="21.7" height="21.7" rx="5.05" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.3" />
    </svg>
  );
}
