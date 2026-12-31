"use client";

import { useState, type FormEvent } from "react";
import { Play } from "lucide-react";

import { Button } from "../host";

import type { RoomSnapshot } from "../model/protocol";
import { rememberName } from "../model/session";
import type { PlayerControls } from "../model/use-player";
import { BUTTON, FIELD } from "./styles";

type JoinCardProps = {
  room: RoomSnapshot;
  me: string;
  player: PlayerControls;
  onName: (name: string) => void;
};

/** What an invited friend sees first: say who you are, then one tap to watch. */
export function JoinCard({ room, me, player, onName }: JoinCardProps) {
  const current = room.viewers.find((viewer) => viewer.id === me)?.name ?? "";
  const [name, setName] = useState<string | null>(null);
  const others = room.viewers.filter((viewer) => viewer.id !== me && viewer.online).map((viewer) => viewer.name);

  const submit = (event: FormEvent) => {
    event.preventDefault();

    const next = name?.trim();

    if (next && next !== current) {
      onName(next);
      void rememberName(next).catch(() => {});
    }

    player.becomeReady();
  };

  if (player.needsFile) {
    return (
      <div className="flex shrink-0 flex-col gap-2 px-3 pb-3">
        <p>
          This room watches <strong className="break-all">{room.media.title}</strong> from everyone’s own device. Nothing
          is uploaded.
        </p>
        <label className="flex h-9 cursor-pointer items-center justify-center rounded-full bg-accent text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent pointer-coarse:h-11">
          Choose Your Copy
          <input
            type="file"
            accept="video/*,audio/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];

              if (file) {
                player.pickFile(file);
              }
            }}
          />
        </label>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex shrink-0 flex-col gap-2 px-3 pb-3">
      <p className="text-[12px] text-mac-secondary">
        {others.length ? `${new Intl.ListFormat("en").format(others)} ${others.length > 1 ? "are" : "is"} here.` : "You’re the first one here."}
      </p>
      <div className="flex gap-2">
        <input
          className={FIELD}
          value={name ?? current}
          onChange={(event) => setName(event.target.value)}
          aria-label="Your name"
          maxLength={24}
          autoComplete="nickname"
          enterKeyHint="go"
        />
        <Button type="submit" variant="primary" className={BUTTON} disabled={!player.loaded}>
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          {player.loaded ? "Watch" : "Loading…"}
        </Button>
      </div>
    </form>
  );
}
