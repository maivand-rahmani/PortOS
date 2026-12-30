"use client";

import type { ScriptRun } from "../../model/use-script-run";

type EditorRunOutputProps = {
  result: ScriptRun;
  onStop: () => void;
  onClose: () => void;
};

export function EditorRunOutput({ result, onStop, onClose }: EditorRunOutputProps) {
  return (
    <section
      aria-label="Script output"
      className="flex max-h-[40%] shrink-0 flex-col border-t border-mac-separator bg-mac-content text-mac-label"
    >
      <header className="flex items-center gap-2 px-3 py-1 text-[11px] text-mac-secondary">
        <span role="status" className="flex-1">
          {result.running ? "Running in Linux…" : result.status}
        </span>
        <button type="button" onClick={result.running ? onStop : onClose} className="rounded px-1.5 hover:bg-mac-fill">
          {result.running ? "Stop" : "Close"}
        </button>
      </header>
      {!result.running && result.output ? (
        <pre className="min-h-0 overflow-auto whitespace-pre-wrap break-words px-3 pb-2 font-mono text-[12px] select-text">
          {result.output}
        </pre>
      ) : null}
    </section>
  );
}
