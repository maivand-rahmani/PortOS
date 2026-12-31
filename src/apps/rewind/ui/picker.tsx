"use client";

import { ChevronRight } from "lucide-react";

import { BackButton, IconButton } from "@/shared/ui/mac";

export type Choice = { id: string; label: string; detail: string };

type Props = {
  title: string;
  subtitle?: string;
  back: string;
  choices: Choice[];
  onBack: () => void;
  onPick: (id: string) => void;
};

/** A titled list to choose one thing from: a chat, or a period. */
export function Picker({ title, subtitle, back, choices, onBack, onPick }: Props) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-md px-5 pb-8 pt-12">
        <BackButton label={back} onClick={onBack} />
        <div className="@max-xl:hidden">
          <IconButton label={back} onClick={onBack}>
            {back}
          </IconButton>
        </div>
        <h1 className="mt-2 text-[24px] font-bold">{title}</h1>
        {subtitle && <p className="text-mac-secondary">{subtitle}</p>}
        <ul className="mt-4 overflow-hidden rounded-mac-window bg-mac-fill">
          {choices.map((choice) => (
            <li key={choice.id} className="border-b border-mac-separator last:border-0">
              <button
                type="button"
                onClick={() => onPick(choice.id)}
                className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left hover:bg-mac-fill focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{choice.label}</span>
                <span className="shrink-0 text-mac-secondary tabular-nums">{choice.detail}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-mac-tertiary" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
