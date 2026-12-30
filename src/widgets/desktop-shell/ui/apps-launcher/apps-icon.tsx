import type { SVGProps } from "react";

const TILES = ["#ff5f57", "#ff9f0a", "#ffd60a", "#32d74b", "#64d2ff", "#0a84ff", "#5e5ce6", "#bf5af2", "#ff375f"];

/** Dock tile of the Apps launcher: a grid of coloured tiles. */
export function AppsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <rect x="2.4" y="2.4" width="19.2" height="19.2" rx="4.8" fill="#eceef3" />
      <rect x="2.55" y="2.55" width="18.9" height="18.9" rx="4.65" fill="none" stroke="#fff" strokeWidth=".3" />
      {TILES.map((color, index) => (
        <rect
          key={color}
          x={5 + (index % 3) * 5}
          y={5 + Math.floor(index / 3) * 5}
          width="4"
          height="4"
          rx="1.2"
          fill={color}
        />
      ))}
    </svg>
  );
}
