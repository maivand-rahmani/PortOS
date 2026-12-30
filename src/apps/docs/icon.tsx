import type { SVGProps } from "react";

export default function DocsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="docs-bg" x1="12" y1="1" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#62c6ff" />
          <stop offset="100%" stopColor="#1579e6" />
        </linearGradient>
        <radialGradient id="docs-glow" cx="8" cy="7" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id="docs-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="0.4" stdDeviation="0.5" floodColor="#000000" floodOpacity="0.3" />
        </filter>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#docs-bg)" filter="url(#docs-shadow)" />
      <path d="M12 7c-1.9-1.4-4.4-1.8-7-1.2v11.6c2.6-.6 5.1-.2 7 1.2 1.9-1.4 4.4-1.8 7-1.2V5.8c-2.6-.6-5.1-.2-7 1.2z" fill="#ffffff" />
      <path d="M12 7v11.6M7 9.2c1-.1 2 .1 2.8.5M7 12c1-.1 2 .1 2.8.5M14.2 9.7c.8-.4 1.8-.6 2.8-.5M14.2 12.5c.8-.4 1.8-.6 2.8-.5" stroke="#1579e6" strokeWidth="0.7" strokeLinecap="round" />
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#docs-glow)" />
      <rect x="1.15" y="1.15" width="21.7" height="21.7" rx="5.05" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.3" />
    </svg>
  );
}
