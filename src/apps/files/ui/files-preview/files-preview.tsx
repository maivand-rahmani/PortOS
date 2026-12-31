"use client";

import { useCallback, useEffect, useState } from "react";

import { File, X } from "lucide-react";

import type { FileNode, FileSystemNode } from "@/entities/file-system";
import { isTextMime } from "@/entities/file-system";
import { files } from "@/processes/os/sdk/files";
import { cn } from "@/shared/lib";

import { formatFileSize, formatNodeDate, NodeIcon } from "../files-shared/files-shared";

type FilesPreviewProps = {
  node: FileSystemNode;
  onClose: () => void;
  readContent: (nodeId: string) => Promise<string | null>;
};

export function FilesPreview({ node, onClose, readContent }: FilesPreviewProps) {
  const [content, setContent] = useState<string | null>(null);
  const [loadedNodeId, setLoadedNodeId] = useState<string | null>(null);

  const isFile = node.type === "file";
  const canPreview = isFile && !node.binary && isTextMime(node.mimeType);
  const loading = canPreview && loadedNodeId !== node.id;

  useEffect(() => {
    if (!canPreview) {
      return;
    }

    let cancelled = false;

    readContent(node.id).then((data) => {
      if (!cancelled) {
        setLoadedNodeId(node.id);
        setContent(data);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [canPreview, node.id, readContent]);

  return (
    <div className="flex h-full w-64 shrink-0 flex-col border-l border-files-border bg-files-sidebar-bg @max-xl:absolute @max-xl:inset-0 @max-xl:z-20 @max-xl:w-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-files-border px-3 py-2">
        <span className="text-[12px] font-medium text-files-text">
          Preview
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="flex h-5 w-5 items-center justify-center rounded pointer-coarse:h-11 pointer-coarse:w-11 text-files-text-secondary hover:bg-files-hover hover:text-files-text"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Icon + metadata */}
      <div className="flex flex-col items-center gap-2 px-4 py-4">
        <NodeIcon node={node} size={56} />

        <div className="text-center">
          <p className="text-[13px] font-medium text-files-text">
            {node.name}
          </p>
          <p className="text-[11px] text-files-text-secondary">
            {node.type === "directory" ? "Folder" : node.extension.toUpperCase() || "File"}
          </p>
        </div>

        <div className="mt-1 w-full space-y-1 text-[11px]">
          {isFile && (
            <MetaRow label="Size" value={formatFileSize(node.size)} />
          )}
          <MetaRow label="Modified" value={formatNodeDate(node.updatedAt)} />
          <MetaRow label="Created" value={formatNodeDate(node.createdAt)} />
          {isFile && (
            <MetaRow label="Type" value={node.mimeType} />
          )}
        </div>
      </div>

      {isFile && node.binary ? <BinaryBody key={node.id} node={node} /> : null}

      {/* Content preview */}
      {canPreview && (
        <div className="flex min-h-0 flex-1 flex-col border-t border-files-border">
          <div className="px-3 py-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-files-text-secondary">
              Content
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
            {loading ? (
              <p className="text-[11px] text-files-text-secondary">
                Loading...
              </p>
            ) : content !== null ? (
              <pre className="whitespace-pre-wrap break-words text-[11px] leading-relaxed text-files-text">
                {content.slice(0, 4000)}
                {content.length > 4000 && (
                  <span className="text-files-text-secondary">
                    {"\n\n"}... ({formatFileSize(content.length - 4000)} more)
                  </span>
                )}
              </pre>
            ) : (
              <p className="text-[11px] text-files-text-secondary">
                No content
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** A file of bytes: its picture, if it is one, and a way out of PortOS. */
function BinaryBody({ node }: { node: FileNode }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let address: string | null = null;
    let cancelled = false;

    void files.readBlob(node.id).then(({ blob }) => {
      if (!cancelled) {
        address = URL.createObjectURL(blob);
        setUrl(address);
      }
    });

    return () => {
      cancelled = true;

      if (address) {
        URL.revokeObjectURL(address);
      }
    };
  }, [node.id]);

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto border-t border-files-border p-3">
      {/* Not SVG: it is a document that can carry scripts. */}
      {url && /^image\/(png|jpe?g|gif|webp)$/.test(node.mimeType) ? (
        // A blob address, which next/image can't serve.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={node.name} className="max-w-full rounded-lg" />
      ) : null}
      {url ? (
        <a
          href={url}
          download={node.name}
          className="flex h-7 shrink-0 items-center rounded-full bg-mac-control px-3 text-[12px] text-mac-label shadow-control pointer-coarse:h-11"
        >
          Save to Device
        </a>
      ) : null}
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-files-text-secondary">{label}</span>
      <span className="truncate text-right text-files-text" title={value}>
        {value}
      </span>
    </div>
  );
}
