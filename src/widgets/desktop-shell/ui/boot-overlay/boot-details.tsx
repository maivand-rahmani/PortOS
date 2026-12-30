"use client";

import { useEffect, useState } from "react";

import { useOSStore } from "@/processes";
import { useLinuxStatus } from "@/processes/os/model/linux";

const LINES = 6;
/** After this long, the desktop can be used while Linux keeps starting. */
const OFFER_SKIP_MS = 6000;

/** What the computer is doing right now, under the progress bar. */
export function BootDetails() {
  const messages = useOSStore((store) => store.bootMessages);
  const step = useLinuxStatus((status) => status.step);
  const log = useLinuxStatus((status) => status.log);
  const setBootPhase = useOSStore((store) => store.setBootPhase);
  const [canSkip, setCanSkip] = useState(false);
  const lines = [...messages, ...log].slice(-LINES);

  useEffect(() => {
    const timer = window.setTimeout(() => setCanSkip(true), OFFER_SKIP_MS);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="mt-6 flex w-[min(560px,90vw)] flex-col items-center gap-3">
      <p role="status" className="h-4 text-[13px] text-white/80">
        {step || messages.at(-1)}
      </p>
      <div aria-hidden="true" className="h-[96px] w-full overflow-hidden text-center font-mono text-[11px] leading-4 text-white/40">
        {lines.map((line, index) => (
          <div key={`${index}-${line}`} className="truncate">
            {line}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setBootPhase("reveal")}
        className={`rounded-full border border-white/25 px-3 py-1 text-[12px] text-white/70 hover:bg-white/10 ${canSkip ? "" : "invisible"}`}
      >
        Use the desktop while Linux starts
      </button>
    </div>
  );
}
