"use client";

import type { FileSystemNode } from "@/entities/file-system";
import { MacDocumentIcon, MacFolderIcon } from "@/shared/ui/mac";

// ── Node Icon Component ─────────────────────────────────

export function NodeIcon({ node, size = 40 }: { node: FileSystemNode; size?: number }) {
  return (
    <div style={{ width: size, height: size }} className="flex-shrink-0">
      {node.type === "directory" ? (
        <MacFolderIcon className="h-full w-full" />
      ) : (
        <MacDocumentIcon extension={node.extension} className="h-full w-full" />
      )}
    </div>
  );
}

// ── Formatted metadata ──────────────────────────────────

/** The grey second line under a name: a file's size or a folder's item count. */
export function describeNode(node: FileSystemNode, childCount: number): string {
  if (node.type === "file") {
    return formatFileSize(node.size);
  }

  return `${childCount} item${childCount === 1 ? "" : "s"}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);

  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatNodeDate(isoString: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoString));
}

export function formatNodeDateShort(isoString: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoString));
}
