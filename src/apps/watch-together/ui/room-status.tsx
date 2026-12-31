"use client";

import { useState, type FormEvent } from "react";
import { Volume2 } from "lucide-react";

import { Button } from "../host";

import type { HostCommand, RoomSnapshot } from "../model/protocol";
import type { PlayerControls } from "../model/use-player";
import { parseMedia } from "../model/media";
import { ReactionBurst } from "./reaction-burst";
import { statusText } from "./status-text";
import { BUTTON, FIELD } from "./styles";

type RoomStatusProps = {
  room: RoomSnapshot;
  me: string;
  connected: boolean;
  canControl: boolean;
  player: PlayerControls;
  failed: string | null;
  onCommand: (command: HostCommand) => void;
};

/** One line under the video that says why it is, or isn't, playing. */
export function RoomStatus({ room, me, connected, canControl, player, failed, onCommand }: RoomStatusProps) {
  const [link, setLink] = useState("");
  const waiting = room.viewers.filter((viewer) => room.waitingFor.includes(viewer.id));
  const text = statusText({ room, me, connected, canControl, player, failed });

  const load = (event: FormEvent) => {
    event.preventDefault();

    const media = parseMedia(link);

    if (media) {
      onCommand({ type: "load", media });
      setLink("");
    }
  };

  return (
    <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-2 px-3 py-1.5">
      <p role="status" className="min-w-0 flex-1 text-mac-secondary">
        {text}
      </p>
      <ReactionBurst messages={room.messages} />
      {player.ready && player.soundBlocked ? (
        <Button variant="primary" className={BUTTON} onClick={player.enableSound}>
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          Turn On Sound
        </Button>
      ) : null}
      {!player.loaded && player.notice ? (
        <Button className={BUTTON} onClick={player.retry}>
          Try Again
        </Button>
      ) : null}
      {canControl && waiting.some((viewer) => viewer.id !== me) ? (
        <Button className={BUTTON} onClick={() => onCommand({ type: "skip" })}>
          Continue Without Them
        </Button>
      ) : null}
      {canControl && player.blocked ? (
        <form onSubmit={load} className="flex w-full gap-2">
          <input
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="Another video link"
            aria-label="Another video link"
            className={FIELD}
          />
          <Button type="submit" className={BUTTON} disabled={!parseMedia(link)}>
            Play This Instead
          </Button>
        </form>
      ) : null}
    </div>
  );
}
