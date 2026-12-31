"use client";

import { useEffect, useState } from "react";

import { ChevronLeft, ChevronRight, File as FileIcon, Folder, X } from "lucide-react";

import { files, IconButton, type FileNode, type FileSystemNode } from "@portos/sdk";

import { formatBytes } from "./transfer-row";

type Crumb = { id: string | null; name: string };

const ROOT: Crumb = { id: null, name: "PortOS" };

/** Picks one file from the PortOS filesystem. */
export function PortosPicker({ path, onPath, onPick, onClose }: {
  path: Crumb[];
  onPath: (path: Crumb[]) => void;
  onPick: (node: FileNode) => void;
  onClose: () => void;
}) {
  const here = path.at(-1) ?? ROOT;
  const [listing, setListing] = useState<{ id: string | null; nodes: FileSystemNode[] } | null>(null);

  useEffect(() => {
    let current = true;

    void files.list(here.id).then((nodes) => {
      if (current) {
        const shown = nodes.filter((node) => !node.isHidden && node.id !== "dir-trash");

        shown.sort((a, b) => Number(a.type === "file") - Number(b.type === "file") || a.name.localeCompare(b.name));
        setListing({ id: here.id, nodes: shown });
      }
    });

    return () => {
      current = false;
    };
  }, [here.id]);

  const nodes = listing?.id === here.id ? listing.nodes : null;

  return (
    <div role="dialog" aria-label="Choose a file from PortOS" className="absolute inset-0 z-10 flex flex-col bg-mac-content">
      <div className="flex items-center gap-1 border-b border-mac-separator px-2 py-1.5">
        {path.length ? (
          <IconButton label="Back" className="pointer-coarse:h-11 pointer-coarse:w-11" onClick={() => onPath(path.slice(0, -1))}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        ) : null}
        <p className="min-w-0 flex-1 truncate px-1 font-semibold">{here.name}</p>
        <IconButton label="Close" className="pointer-coarse:h-11 pointer-coarse:w-11" onClick={onClose}>
          <X className="h-4 w-4" aria-hidden="true" />
        </IconButton>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto p-2">
        {nodes?.length === 0 ? <li className="p-4 text-center text-mac-secondary">This folder is empty.</li> : null}
        {nodes?.map((node) => (
          <li key={node.id}>
            <button
              type="button"
              onClick={() => (node.type === "directory" ? onPath([...path, { id: node.id, name: node.name }]) : onPick(node))}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-mac-fill pointer-coarse:min-h-11"
            >
              {node.type === "directory" ? (
                <Folder className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              ) : (
                <FileIcon className="h-4 w-4 shrink-0 text-mac-secondary" aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1 truncate">{node.name}</span>
              {node.type === "directory" ? (
                <ChevronRight className="h-4 w-4 shrink-0 text-mac-tertiary" aria-hidden="true" />
              ) : (
                <span className="shrink-0 text-[11px] text-mac-secondary">{formatBytes(node.size)}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
