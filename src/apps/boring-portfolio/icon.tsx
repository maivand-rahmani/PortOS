import type { SVGProps } from "react";

export default function BoringPortfolioIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="boring-bg" x1="5" y1="2" x2="19" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <radialGradient id="boring-glow" cx="8" cy="7" r="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id="boring-shadow" x="-10%" y="-10%" width="130%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.2" floodColor="#64748b" floodOpacity="0.35" />
        </filter>
      </defs>
      <path d="M7 2h7l5 5v12a3 3 0 0 1-3 3H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" fill="url(#boring-bg)" filter="url(#boring-shadow)" />
      <path d="M7 2h7l5 5v12a3 3 0 0 1-3 3H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" fill="url(#boring-glow)" />
      <path d="M14 2v3a2 2 0 0 0 2 2h3" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m10 11-2.2 2.4L10 15.8M14 11l2.2 2.4L14 15.8" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 19h6" stroke="#64748b" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
      <rect x="5" y="2" width="8" height="6" rx="3" fill="white" opacity="0.14" />
    </svg>
  );
}
