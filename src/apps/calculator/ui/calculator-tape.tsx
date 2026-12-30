import { Copy, NotebookPen, Pin, Trash2 } from "lucide-react";

import { cn } from "@/shared/lib";
import { IconButton } from "@/shared/ui/mac";

import { formatTapeTimestamp } from "../model/calculator-tape";
import type { CalculationTapeEntry } from "../model/types";

type CalculatorTapeProps = {
  activeEntryId: string | null;
  entries: CalculationTapeEntry[];
  message: string;
  onClearTape: () => void;
  onCopy: () => void;
  onSendToNotes: () => void;
  onSelectEntry: (entry: CalculationTapeEntry) => void;
  onTogglePin: (entryId: string) => void;
};

export function CalculatorTape({
  activeEntryId,
  entries,
  message,
  onClearTape,
  onCopy,
  onSendToNotes,
  onSelectEntry,
  onTogglePin,
}: CalculatorTapeProps) {
  return (
    <section aria-label="History" className="flex min-h-0 flex-1 flex-col bg-mac-content text-mac-label">
      <div className="flex items-center justify-end gap-1 px-2">
        <IconButton label="Copy result" onClick={onCopy}>
          <Copy className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton label="Send to Notes" disabled={entries.length === 0} onClick={onSendToNotes}>
          <NotebookPen className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton label="Clear history" disabled={entries.length === 0} onClick={onClearTape}>
          <Trash2 className="h-3.5 w-3.5" />
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-2">
        {entries.length === 0 ? (
          <p className="pt-6 text-center text-mac-secondary">No history yet</p>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.id}
              className={cn("flex items-center gap-1 rounded-md", entry.id === activeEntryId && "bg-mac-fill")}
            >
              <button type="button" onClick={() => onSelectEntry(entry)} className="min-w-0 flex-1 px-2 py-1 text-right">
                <span className="block truncate text-[11px] text-mac-secondary">
                  {formatTapeTimestamp(entry.createdAt)} · {entry.expression}
                </span>
                <span className="block truncate text-[18px]">{entry.result}</span>
              </button>
              <IconButton label={entry.pinned ? "Unpin" : "Pin"} active={entry.pinned} onClick={() => onTogglePin(entry.id)}>
                <Pin className="h-3 w-3" />
              </IconButton>
            </div>
          ))
        )}
      </div>
      <p className="truncate px-2 py-1 text-[11px] text-mac-secondary">{message}</p>
    </section>
  );
}
