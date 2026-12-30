import type { SVGProps } from "react";

export default function SettingsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <defs>
        <linearGradient id="settings-bg" x1="12" y1="1" x2="12" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c7c7cc" />
          <stop offset="100%" stopColor="#6e6e73" />
        </linearGradient>
        <radialGradient id="settings-glow" cx="8" cy="7" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id="settings-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="0.4" stdDeviation="0.5" floodColor="#000000" floodOpacity="0.3" />
        </filter>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#settings-bg)" filter="url(#settings-shadow)" />
      <path d="M12.00 4.40L12.00 3.00" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14.91 4.98L15.44 3.69" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M17.37 6.63L18.36 5.64" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M19.02 9.09L20.31 8.56" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M19.60 12.00L21.00 12.00" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M19.02 14.91L20.31 15.44" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M17.37 17.37L18.36 18.36" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14.91 19.02L15.44 20.31" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12.00 19.60L12.00 21.00" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9.09 19.02L8.56 20.31" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M6.63 17.37L5.64 18.36" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M4.98 14.91L3.69 15.44" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M4.40 12.00L3.00 12.00" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M4.98 9.09L3.69 8.56" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M6.63 6.63L5.64 5.64" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9.09 4.98L8.56 3.69" stroke="#3a3a3c" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="12" cy="12" r="7.6" fill="#3a3a3c" />
      <circle cx="12" cy="12" r="6" fill="#d1d1d6" />
      <circle cx="12" cy="12" r="1.8" fill="#3a3a3c" />
      <path d="M12 12V6M12 12l5.2 3M12 12l-5.2 3" stroke="#3a3a3c" strokeWidth="1.2" />
      <rect x="1" y="1" width="22" height="22" rx="5.2" fill="url(#settings-glow)" />
      <rect x="1.15" y="1.15" width="21.7" height="21.7" rx="5.05" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="0.3" />
    </svg>
  );
}
