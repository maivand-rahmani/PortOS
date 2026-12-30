import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { Search } from "lucide-react";

import { cn } from "@/shared/lib";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "primary" | "destructive";
};

export function Button({ variant = "default", className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-7 items-center justify-center gap-1.5 rounded-md px-3 text-[13px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.16),0_1px_1.5px_rgba(0,0,0,0.12)] active:brightness-95 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent",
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
        "inline-flex h-7 min-w-8 items-center justify-center gap-1 rounded-md px-1.5 text-mac-secondary hover:bg-mac-fill hover:text-mac-label disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-accent",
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
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex shrink-0 rounded-[7px] bg-mac-fill p-0.5", className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          aria-label={option.title}
          title={option.title}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex h-6 min-w-8 flex-1 items-center justify-center whitespace-nowrap rounded-[5px] px-2.5 text-[12px] text-mac-label focus-visible:outline-2 focus-visible:outline-accent",
            option.value === value && "bg-mac-control font-medium shadow-[0_1px_3px_rgba(0,0,0,0.18)]",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SearchField({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("relative block", className)}>
      <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mac-secondary" aria-hidden="true" />
      <input
        type="search"
        aria-label={props.placeholder ?? "Search"}
        className="h-7 w-full rounded-md border border-mac-separator bg-mac-control pl-7 pr-2 text-[13px] text-mac-label outline-none placeholder:text-mac-tertiary focus:ring-3 focus:ring-accent/40"
        {...props}
      />
    </label>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        checked ? "bg-accent" : "bg-mac-tertiary",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white shadow transition-all",
          checked ? "left-[18px]" : "left-0.5",
        )}
      />
    </button>
  );
}
