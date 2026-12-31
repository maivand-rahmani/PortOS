"use client";

import { useEffect, useRef, useState } from "react";
import { History } from "lucide-react";

import type { AppComponentProps } from "@/entities/app";

import { useCalculatorController } from "../model/use-calculator-controller";
import { CalculatorDisplay } from "./calculator-display";
import { CalculatorKeypad } from "./calculator-keypad";
import { CalculatorTape } from "./calculator-tape";

export function CalculatorApp(_props: AppComponentProps) {
  const [showHistory, setShowHistory] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const {
    activeEntry,
    clearTape,
    copyResult,
    error,
    expression,
    handleBackspace,
    handleKey,
    selectTapeEntry,
    sendToNotes,
    status,
    tape,
    togglePin,
  } = useCalculatorController();

  useEffect(() => {
    rootRef.current?.focus();
  }, []);

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onPointerDown={() => rootRef.current?.focus()}
      onKeyDown={(event) => {
        const allowedKeys = "0123456789+-*/().%";

        if (allowedKeys.includes(event.key)) {
          event.preventDefault();
          handleKey(event.key);
          return;
        }

        if (event.key === "Enter") {
          event.preventDefault();
          handleKey("=");
          return;
        }

        if (event.key === "Backspace") {
          event.preventDefault();
          handleBackspace();
          return;
        }

        if (event.key === "Escape") {
          event.preventDefault();
          handleKey("AC");
        }
      }}
      className="flex h-full min-h-0 flex-col bg-calc-bg outline-none"
    >
      <div data-window-drag className="flex h-[52px] shrink-0 items-center justify-end px-2 landscape:phone:h-8">
        <button
          type="button"
          aria-label="History"
          aria-pressed={showHistory}
          onClick={() => setShowHistory((value) => !value)}
          className="rounded-md p-1.5 pointer-coarse:p-3.5 landscape:phone:p-1.5 text-white/70 hover:bg-white/10"
        >
          <History className="h-4 w-4" />
        </button>
      </div>
      {showHistory ? (
        <CalculatorTape
          activeEntryId={activeEntry?.id ?? null}
          entries={tape}
          message={status.message}
          onClearTape={clearTape}
          onCopy={() => void copyResult()}
          onSendToNotes={() => void sendToNotes()}
          onSelectEntry={selectTapeEntry}
          onTogglePin={togglePin}
        />
      ) : (
        <CalculatorDisplay error={error} expression={expression} />
      )}
      <CalculatorKeypad onKey={handleKey} />
    </div>
  );
}
