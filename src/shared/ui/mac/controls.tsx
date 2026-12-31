import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { Search } from "lucide-react";

import { cn } from "@/shared/lib";

import { useGlassSettings } from "../glass/glass-settings";
import { Switch as GlassSwitch } from "../liquid-glass/controls/Switch";
import { RangeSlider } from "../liquid-glass/controls/RangeSlider";
import { GlassTabs } from "../liquid-glass/glass-tabs";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "primary" | "destructive";
};

export function Button({ variant = "default", className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-7 items-center justify-center gap-1.5 rounded-full px-3 pointer-coarse:h-11 pointer-coarse:px-4 text-[13px] shadow-control active:brightness-95 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent",
        variant === "primary" ? "bg-accent text-white" : "bg-mac-control text-mac-label",
        variant === "destructive" && "text-red-500",
        className,
      )}
      {...props}
    />
  );
}

/** Borderless toolbar button. */
export function IconButton({
  className,
  active,
  label,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        "inline-flex h-7 min-w-8 items-center pointer-coarse:h-11 pointer-coarse:min-w-11 justify-center gap-1 rounded-full px-1.5 text-mac-secondary hover:bg-mac-fill hover:text-mac-label disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-accent",
        active && "bg-mac-fill text-mac-label",
        className,
      )}
      {...props}
    />
  );
}

type SegmentedProps<T extends string> = {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: ReactNode; title?: string }>;
  onChange: (value: T) => void;
  className?: string;
};

export function Segmented<T extends string>({ label, value, options, onChange, className }: SegmentedProps<T>) {
  return (
    <GlassTabs<T>
      aria-label={label}
      size="sm"
      value={value}
      onValueChange={onChange}
      className={cn("shrink-0 pointer-coarse:[&_button]:min-h-10", className)}
      options={options.map((option) => ({ value: option.value, label: option.label, "aria-label": option.title }))}
    />
  );
}

export function SearchField({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("relative block", className)}>
      <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mac-secondary" aria-hidden="true" />
      <input
        type="search"
        aria-label={props.placeholder ?? "Search"}
        className="h-8 w-full pointer-coarse:h-11 rounded-full bg-mac-control pl-7 pr-3 shadow-control text-[13px] text-mac-label outline-none placeholder:text-mac-tertiary focus:ring-3 focus:ring-accent/40"
        {...props}
      />
    </label>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  const { accent, dark } = useGlassSettings();

  return (
    // The row already shows the name, so the switch's own label is only for screen readers.
    <span className="inline-flex shrink-0 [&_button]:shadow-[inset_0_0_0_1px_rgba(128,128,128,0.45)] [&_label]:sr-only [&>div]:gap-0">
      <GlassSwitch
        checked={checked}
        onChange={onChange}
        label={label}
        size="sm"
        color={accent}
        theme={dark ? "dark" : "light"}
      />
    </span>
  );
}

/** Slider with a glass thumb. `label` names it for screen readers. */
export function Slider({
  value,
  onChange,
  label,
  min = 0,
  max = 100,
}: {
  value: number;
  onChange: (next: number) => void;
  label: string;
  min?: number;
  max?: number;
}) {
  const { accent, dark } = useGlassSettings();

  return (
    <div className="w-32 [&_label]:sr-only">
      <RangeSlider
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        label={label}
        showValue={false}
        size="sm"
        color={accent}
        theme={dark ? "dark" : "light"}
      />
    </div>
  );
}
