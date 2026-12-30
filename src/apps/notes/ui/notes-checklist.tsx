import { Check } from "lucide-react";

import { cn } from "@/shared/lib";

import { readChecklist } from "../model/notes-checklist";

/** Tappable circles for the `- [ ]` lines of a note. */
export function NotesChecklist({ body, onToggle }: { body: string; onToggle: (line: number) => void }) {
  const items = readChecklist(body);

  if (items.length === 0) {
    return null;
  }

  return (
    <ul aria-label="Checklist" className="mt-3 max-h-[40%] shrink-0 overflow-auto border-b border-mac-separator pb-2">
      {items.map((item) => (
        <li key={item.line}>
          <button
            type="button"
            role="checkbox"
            aria-checked={item.done}
            onClick={() => onToggle(item.line)}
            className="flex w-full items-center gap-2 py-1 text-left text-[14px]"
          >
            <span
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                item.done ? "border-[#ff9f0a] bg-[#ff9f0a] text-white" : "border-mac-tertiary",
              )}
            >
              {item.done ? <Check className="h-3 w-3 stroke-3" aria-hidden="true" /> : null}
            </span>
            <span className={cn("min-w-0 truncate", item.done && "text-mac-secondary line-through")}>
              {item.text || "Empty item"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
