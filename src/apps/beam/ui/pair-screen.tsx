"use client";

import { useState, type FormEvent } from "react";

import { Check, Link2, Share } from "lucide-react";

import { Button } from "@portos/sdk";

import { formatCode, pairingLink, parseCode } from "../model/protocol";

import { QrCode } from "./qr-code";
import { FIELD, TOUCH } from "./styles";

type PairScreenProps = {
  code: string | null;
  connecting: boolean;
  onJoin: (code: string) => void;
  onCancel: () => void;
};

export function PairScreen({ code, connecting, onJoin, onCancel }: PairScreenProps) {
  const [entry, setEntry] = useState("");
  const [copied, setCopied] = useState(false);
  const typed = parseCode(entry);
  const link = code ? pairingLink(window.location.origin, code) : "";

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (typed) {
      onJoin(typed);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // No clipboard here: the code and the QR code still work.
    }
  };

  if (connecting) {
    return (
      <div className="m-auto flex flex-col items-center gap-4 px-6 text-center" role="status">
        <Rings>
          <span className="h-4 w-4 rounded-full bg-accent" />
        </Rings>
        <p className="text-[15px] font-semibold">Connecting…</p>
        <Button className={TOUCH} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div className="relative isolate m-auto flex w-full max-w-sm flex-col items-center gap-3 px-6 py-6 text-center">
      <h2 className="text-[20px] font-semibold">Send anything to another device</h2>
      <p className="text-mac-secondary">Scan this with your other device’s camera, or type the code into Beam there.</p>

      <Rings>
        <div className="relative h-44 w-44">
          {code ? <QrCode text={link} label="QR code that pairs another device" /> : <div className="h-full w-full rounded-2xl bg-mac-fill" />}
        </div>
      </Rings>

      <p className="font-mono text-[28px] font-semibold tracking-[0.18em]" aria-label="Pairing code" data-testid="beam-code">
        {code ? formatCode(code) : "··· ···"}
      </p>

      <div className="flex flex-wrap justify-center gap-2">
        <Button className={TOUCH} disabled={!code} onClick={() => void copy()}>
          <span className="flex items-center gap-1.5">
            {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Link2 className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? "Copied" : "Copy Link"}
          </span>
        </Button>
        {"share" in navigator ? (
          <Button className={TOUCH} disabled={!code} onClick={() => void navigator.share({ url: link }).catch(() => {})}>
            <span className="flex items-center gap-1.5">
              <Share className="h-3.5 w-3.5" aria-hidden="true" />
              Share
            </span>
          </Button>
        ) : null}
      </div>

      <form onSubmit={submit} className="mt-2 flex w-full gap-2 border-t border-mac-separator pt-4">
        <input
          className={FIELD}
          value={entry}
          onChange={(event) => setEntry(event.target.value)}
          placeholder="Code from another device"
          aria-label="Code from another device"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <Button type="submit" variant="primary" className={TOUCH} disabled={!typed}>
          Connect
        </Button>
      </form>
    </div>
  );
}

/** Rings spreading outwards while this device looks for the other one. */
function Rings({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid h-56 w-56 shrink-0 place-items-center">
      {["", "[animation-delay:1s]", "[animation-delay:2s]"].map((delay) => (
        <span
          key={delay}
          aria-hidden="true"
          className={`absolute inset-6 -z-10 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite] rounded-full border-2 border-accent/30 motion-reduce:hidden ${delay}`}
        />
      ))}
      {children}
    </div>
  );
}
