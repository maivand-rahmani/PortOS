import { useId, type SVGProps } from "react";

/** macOS-style folder: darker back tab, lighter front face with a lip. */
export function MacFolderIcon(props: SVGProps<SVGSVGElement>) {
  const id = useId();

  return (
    <svg viewBox="0 0 64 52" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id={`${id}-back`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4db4f0" />
          <stop offset="100%" stopColor="#2b86cc" />
        </linearGradient>
        <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#97dcff" />
          <stop offset="100%" stopColor="#4fb3ee" />
        </linearGradient>
      </defs>
      <path d="M3 9a5 5 0 0 1 5-5h14c2 0 3 .6 4.4 2l2.6 2.6h27a5 5 0 0 1 5 5V40H3z" fill={`url(#${id}-back)`} />
      <rect x="3" y="14" width="58" height="35" rx="5" fill={`url(#${id}-front)`} />
      <rect x="4" y="14.6" width="56" height="1.2" rx=".6" fill="#fff" opacity=".65" />
      <rect x="3" y="44" width="58" height="5" rx="2.5" fill="#1f6fb0" opacity=".12" />
    </svg>
  );
}

const BADGE_COLORS: Record<string, string> = {
  md: "#5856d6",
  json: "#d97706",
  ts: "#2f6fc0",
  tsx: "#2f6fc0",
  js: "#a16207",
  jsx: "#a16207",
  html: "#d9480f",
  css: "#1971c2",
  csv: "#2b8a3e",
};

/** macOS-style document: white page with a folded corner and a type label. */
export function MacDocumentIcon({
  extension = "",
  ...props
}: SVGProps<SVGSVGElement> & { extension?: string }) {
  const id = useId();
  const ink = BADGE_COLORS[extension.toLowerCase()] ?? "#8e8e93";

  return (
    <svg viewBox="0 0 44 56" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id={`${id}-page`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#eef0f3" />
        </linearGradient>
      </defs>
      <path
        d="M4 5a3 3 0 0 1 3-3h21l12 12v37a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"
        fill={`url(#${id}-page)`}
        stroke="#000"
        strokeOpacity=".16"
      />
      <path d="M28 2v9a3 3 0 0 0 3 3h9z" fill="#d7dae0" />
      <path d="M10 21h24M10 26h24M10 31h24M10 36h15" stroke="#c6c9d0" strokeWidth="1.6" strokeLinecap="round" />
      {extension ? (
        <text x="22" y="48.5" textAnchor="middle" fill={ink} fontSize="8.5" fontWeight="800">
          {extension.toUpperCase().slice(0, 4)}
        </text>
      ) : null}
    </svg>
  );
}
