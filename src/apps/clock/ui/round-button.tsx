import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/shared/lib";

const TONES = {
  neutral: "bg-mac-fill text-mac-label",
  go: "bg-[#30d158]/25 text-[#1f9d42]",
  stop: "bg-[#ff453a]/25 text-[#e0352b]",
  pause: "bg-[#ff9f0a]/25 text-[#c97a00]",
} as const;

export function RoundButton({
  tone = "neutral",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof TONES }) {
  return (
    <button
      type="button"
      className={cn("h-[72px] w-[72px] rounded-full text-[14px] disabled:opacity-40", TONES[tone], className)}
      {...props}
    />
  );
}
