import { cn } from "@/shared/lib";

type AnalogFaceProps = { hours: number; minutes: number; seconds: number };

export function AnalogFace({ hours, minutes, seconds }: AnalogFaceProps) {
  const isNight = hours < 6 || hours >= 18;
  const ink = isNight ? "#ffffff" : "#1c1c1e";
  const hands = [
    { angle: hours * 30 + minutes / 2, length: 26, width: 4, color: ink },
    { angle: minutes * 6, length: 38, width: 3, color: ink },
    { angle: seconds * 6, length: 40, width: 1.2, color: "#ff9f0a" },
  ];

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={cn("h-28 w-28 rounded-full", isNight ? "bg-[#1c1c1e]" : "bg-white", "shadow-[0_0_0_0.5px_rgba(128,128,128,0.6),0_4px_12px_rgba(0,0,0,0.18)]")}
    >
      {Array.from({ length: 12 }, (_, index) => (
        <text
          key={index}
          x={50 + 39 * Math.sin(((index + 1) * Math.PI) / 6)}
          y={50 - 39 * Math.cos(((index + 1) * Math.PI) / 6) + 3}
          textAnchor="middle"
          fontSize="9"
          fill={ink}
        >
          {index + 1}
        </text>
      ))}
      {hands.map((hand) => (
        <line
          key={hand.length}
          x1="50"
          y1="50"
          x2="50"
          y2={50 - hand.length}
          stroke={hand.color}
          strokeWidth={hand.width}
          strokeLinecap="round"
          transform={`rotate(${hand.angle} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="2.5" fill="#ff9f0a" />
    </svg>
  );
}
