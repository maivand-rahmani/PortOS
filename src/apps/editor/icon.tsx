import type { SVGProps } from "react";

export default function EditorIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="editor-bg" x1="12" y1="1" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#eef1f6" />
          <stop offset="100%" stopColor="#cfd5df" />
        </linearGradient>
        <radialGradient id="editor-glow" cx="8" cy="7" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id="editor-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="0.4" stdDeviation="0.5" floodColor="#000000" floodOpacity="0.3" />
        </filter>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#editor-bg)" filter="url(#editor-shadow)" />
      <rect x="5" y="3.8" width="12" height="16.4" rx="1.4" fill="#ffffff" />
      <path d="M7.4 8h7.2M7.4 10.8h7.2M7.4 13.6h4.4" stroke="#8e8e93" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M19.2 7.6l-7 9.4-.6 2.4 2.1-1.3 7-9.4z" fill="#ff9f0a" />
      <path d="M12.2 17l1.5 1.1" stroke="#7a4a00" strokeWidth="0.6" />
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#editor-glow)" />
      <rect x="1.15" y="1.15" width="21.7" height="21.7" rx="5.05" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.3" />
    </svg>
  );
}
