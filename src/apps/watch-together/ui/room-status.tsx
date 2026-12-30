"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/shared/ui/mac";

import type { HostCommand, RoomSnapshot } from "../model/protocol";
import type { PlayerControls } from "../model/use-player";
import { parseVideoId } from "../model/youtube-link";

type RoomStatusProps = {
  room: RoomSnapshot;
  me: string;
  connected: boolean;
  isHost: boolean;
  player: PlayerControls;
  failed: string | null;
  onCommand: (command: HostCommand) => void;
};

const names = (list: string[]) => new Intl.ListFormat("en").format(list);

/** One line above the video that says why it is, or isn't, playing. */
export function RoomStatus({ room, me, connected, isHost, player, failed, onCommand }: RoomStatusProps) {
  const [link, setLink] = useState("");
  const waiting = room.viewers.filter((viewer) => room.waitingFor.includes(viewer.id));
  const waitingNames = waiting.map((viewer) => (viewer.id === me ? "you" : viewer.name));
  const host = room.viewers.find((viewer) => viewer.isHost);
  let text = "";

  if (!connected) {
    text = "Reconnecting…";
  } else if (player.blocked) {
    text = isHost
      ? "YouTube won’t play this video here. Choose another one."
      : "YouTube won’t play this video here. The others carry on without you.";
  } else if (failed || player.notice) {
    text = failed ?? player.notice ?? "";
  } else if (waiting.length) {
    text = `Paused: waiting for ${names(waitingNames)} to finish buffering.`;
  } else if (!player.ready) {
    text = "Press Ready to watch with the room.";
  } else if (host && !host.online) {
    text = "The host is disconnected.";
  } else if (host?.video === "blocked") {
    text = "The host can’t play this video.";
  } else if (room.intent === "pause") {
    text = isHost ? "Paused." : "Paused by the host.";
  } else {
    text = "Playing in sync.";
  }

  const load = (event: FormEvent) => {
    event.preventDefault();

    const videoId = parseVideoId(link);

    if (videoId) {
      onCommand({ type: "load", videoId });
      setLink("");
    }
  };

  return (
    <div className="flex min-h-11 flex-wrap items-center gap-2 px-3 py-1.5">
      <p role="status" className="min-w-0 flex-1">
        {text}
      </p>
      {!player.ready && !player.blocked ? (
        <Button variant="primary" disabled={!player.loaded} onClick={player.becomeReady}>
          {player.loaded ? "Ready" : "Loading…"}
        </Button>
      ) : null}
      {!player.loaded && player.notice ? <Button onClick={player.retry}>Try Again</Button> : null}
      {isHost && waiting.some((viewer) => viewer.id !== me) ? (
        <Button onClick={() => onCommand({ type: "skip" })}>Continue Without Them</Button>
      ) : null}
      {isHost && player.blocked ? (
        <form onSubmit={load} className="flex w-full gap-2">
          <input
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="Another YouTube link"
            aria-label="Another YouTube link"
            className="h-7 min-w-0 flex-1 rounded-full bg-mac-control px-3 text-[13px] shadow-control outline-none focus:ring-3 focus:ring-accent/40"
          />
          <Button type="submit" disabled={!parseVideoId(link)}>
            Play This Instead
          </Button>
        </form>
      ) : null}
    </div>
  );
}
