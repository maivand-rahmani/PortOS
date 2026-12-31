"use client";

import { useEffect, useMemo, useState } from "react";

import { Check, Copy, Download, ExternalLink, File as FileIcon, FolderOpen, X } from "lucide-react";

import { IconButton, openNode } from "@portos/sdk";

import { isUnfinished, type TransferItem } from "../model/transfer";

const UNITS = ["KB", "MB", "GB"];

export function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const power = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length);
  const value = bytes / 1024 ** power;

  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${UNITS[power - 1]}`;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = name;
  link.click();
  // Some browsers start the download only after this call returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const LINK = /^https?:\/\/\S+$/i;
const ACTION = "pointer-coarse:h-11 pointer-coarse:w-11";

export function TransferRow({ item, onCancel }: { item: TransferItem; onCancel: (id: string) => void }) {
  const mine = item.direction === "out";

  return (
    <li className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] min-w-0 rounded-2xl px-3 py-2 ${mine ? "bg-accent/20" : "bg-mac-fill"}`}>
        {item.kind === "text" ? <TextBody text={item.text} /> : <FileBody item={item} onCancel={onCancel} />}
      </div>
    </li>
  );
}

function TextBody({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex items-end gap-1">
      <p className="min-w-0 whitespace-pre-wrap break-words select-text">{text}</p>
      {LINK.test(text.trim()) ? (
        <a href={text.trim()} target="_blank" rel="noreferrer" aria-label="Open link" className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-accent hover:bg-mac-fill ${ACTION}`}>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      ) : null}
      <IconButton
        label={copied ? "Copied" : "Copy text"}
        className={ACTION}
        onClick={() =>
          void navigator.clipboard?.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          })
        }
      >
        {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      </IconButton>
    </div>
  );
}

function statusLine(item: Extract<TransferItem, { kind: "file" }>) {
  const size = formatBytes(item.size);

  switch (item.status) {
    case "queued":
      return `${size} · Waiting`;
    case "sending":
    case "receiving":
      return `${formatBytes(item.moved)} of ${size}`;
    case "saving":
      return `${size} · Saving…`;
    case "done":
      return `${size} · ${item.direction === "out" ? "Delivered" : "Saved to Downloads"}`;
    case "cancelled":
      return "Cancelled";
    case "failed":
      return item.problem ?? "Failed";
  }
}

/** The picture itself, for a file that is one and is here in full. */
function usePreview(blob: Blob | undefined, mime: string) {
  const url = useMemo(
    // Not SVG: it is a document that can carry scripts, not just a picture.
    () => (blob && /^image\/(png|jpe?g|gif|webp)$/.test(mime) ? URL.createObjectURL(blob) : null),
    [blob, mime],
  );

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  return url;
}

function FileBody({ item, onCancel }: { item: Extract<TransferItem, { kind: "file" }>; onCancel: (id: string) => void }) {
  const preview = usePreview(item.blob, item.mime);
  const moving = item.status === "sending" || item.status === "receiving";
  const received = item.direction === "in" && !isUnfinished(item) && item.blob;

  return (
    <div className="flex w-64 max-w-full flex-col gap-1.5">
      {preview ? (
        // A blob address, which next/image can't serve.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="max-h-44 w-full rounded-lg object-cover" />
      ) : null}
      <div className="flex items-center gap-2">
        <FileIcon className="h-6 w-6 shrink-0 text-mac-secondary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium" title={item.name}>
            {item.name}
          </p>
          <p className={`text-[11px] ${item.status === "failed" ? "text-status-error" : "text-mac-secondary"}`}>{statusLine(item)}</p>
        </div>
        {isUnfinished(item) && item.status !== "saving" ? (
          <IconButton label={`Cancel ${item.name}`} className={ACTION} onClick={() => onCancel(item.id)}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </IconButton>
        ) : null}
        {received ? (
          <IconButton label={`Save ${item.name} to this device`} className={ACTION} onClick={() => download(received, item.name)}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </IconButton>
        ) : null}
        {item.direction === "in" && item.nodeId ? (
          <IconButton label={`Show ${item.name} in PortOS`} className={ACTION} onClick={() => void openNode(item.nodeId!)}>
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
          </IconButton>
        ) : null}
      </div>
      {moving ? (
        <div
          role="progressbar"
          aria-label={`${item.name} progress`}
          aria-valuenow={Math.round((item.moved / Math.max(item.size, 1)) * 100)}
          className="h-1 overflow-hidden rounded-full bg-mac-fill"
        >
          <div className="h-full origin-left rounded-full bg-accent" style={{ transform: `scaleX(${item.moved / Math.max(item.size, 1)})` }} />
        </div>
      ) : null}
    </div>
  );
}
