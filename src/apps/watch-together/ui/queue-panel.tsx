"use client";

import { useState, type FormEvent } from "react";
import { Play, X } from "lucide-react";

import { Button, IconButton } from "../host";

import type { QueueItem } from "../model/protocol";
import { mediaLabel, parseMedia, whyNot, type Media } from "../model/media";
import { BUTTON, FIELD, ICON_BUTTON } from "./styles";
import { Thumbnail } from "./thumbnail";

type QueuePanelProps = {
  queue: QueueItem[];
  canControl: boolean;
  myName: string;
  onAdd: (media: Media) => void;
  onRemove: (itemId: number) => void;
  onPlay: (itemId: number) => void;
};

export function QueuePanel({ queue, canControl, myName, onAdd, onRemove, onPlay }: QueuePanelProps) {
  const [link, setLink] = useState("");
  const media = parseMedia(link);

  const add = (event: FormEvent) => {
    event.preventDefault();

    if (media) {
      onAdd(media);
      setLink("");
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <form onSubmit={add} className="flex shrink-0 gap-2 px-2 pb-2">
        <input
          className={FIELD}
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder="Add a video link"
          aria-label="Add a video link"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <Button type="submit" className={BUTTON} disabled={!media}>
          Add
        </Button>
      </form>
      {link && !media ? <p className="px-3 pb-2 text-[11px] text-mac-secondary">{whyNot(link)}</p> : null}
      <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain px-2 pb-2">
        {queue.length ? null : (
          <li className="px-2 py-4 text-center text-mac-tertiary">Line up what to watch after this one.</li>
        )}
        {queue.map((item) => (
          <li key={item.id} className="flex items-center gap-2 rounded-lg bg-mac-fill p-1.5">
            <Thumbnail media={item.media} className="h-11 w-20 shrink-0 rounded-md" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px]">{mediaLabel(item.media)}</span>
              <span className="block truncate text-[11px] text-mac-secondary">Added by {item.addedBy}</span>
            </span>
            {canControl ? (
              <IconButton label="Play now" className={ICON_BUTTON} onClick={() => onPlay(item.id)}>
                <Play className="h-4 w-4" />
              </IconButton>
            ) : null}
            {canControl || item.addedBy === myName ? (
              <IconButton label="Remove from queue" className={ICON_BUTTON} onClick={() => onRemove(item.id)}>
                <X className="h-4 w-4" />
              </IconButton>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
