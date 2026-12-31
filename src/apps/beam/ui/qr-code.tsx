import { useMemo } from "react";

import { encode } from "uqr";

/** Black on white in both appearances: cameras read it best that way. */
export function QrCode({ text, label }: { text: string; label: string }) {
  const { path, size } = useMemo(() => {
    const code = encode(text, { border: 2, ecc: "M" });
    const squares = code.data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")));

    return { path: squares.join(""), size: code.size };
  }, [text]);

  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className="h-full w-full rounded-2xl bg-white">
      <path d={path} fill="black" />
    </svg>
  );
}
