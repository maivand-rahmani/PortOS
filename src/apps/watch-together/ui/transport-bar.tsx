"use client";

import { useState } from "react";
import { Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react";

import { IconButton, Slider } from "@/shared/ui/mac";

import type { HostCommand, RoomSnapshot } from "../model/protocol";
import type { RoomClient } from "../model/room-client";
import { formatTime, positionAt } from "../model/sync";
import type { PlayerControls } from "../model/use-player";

type TransportBarProps = {
  room: RoomSnapshot;
  client: RoomClient;
  isHost: boolean;
  player: PlayerControls;
  onCommand: (command: HostCommand) => void;
};

const SKIP_SECONDS = 10;

export function TransportBar({ room, client, isHost, player, onCommand }: TransportBarProps) {
  const [scrub, setScrub] = useState<number | null>(null);
  const { time, duration } = player.progress;
  const shown = scrub ?? time;
  const playing = room.intent === "play";

  const seek = (position: number) =>
    onCommand({ type: "seek", position: Math.min(Math.max(0, position), duration || position) });
  const jump = (by: number) => seek(positionAt(room.clock, client.serverNow()) + by);
  const commitScrub = () => {
    if (scrub !== null) {
      seek(scrub);
      setScrub(null);
    }
  };

  return (
    <div className="flex shrink-0 items-center gap-2 px-3 py-2">
      {isHost ? (
        <>
          <IconButton label="Back 10 seconds" onClick={() => jump(-SKIP_SECONDS)}>
            <RotateCcw className="h-4 w-4" />
          </IconButton>
          <IconButton
            label={playing ? "Pause for everyone" : "Play for everyone"}
            onClick={() => {
              if (!playing) {
                player.prime();
              }

              onCommand({ type: playing ? "pause" : "play" });
            }}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </IconButton>
          <IconButton label="Forward 10 seconds" onClick={() => jump(SKIP_SECONDS)}>
            <RotateCw className="h-4 w-4" />
          </IconButton>
        </>
      ) : null}
      <span className="shrink-0 tabular-nums text-[11px] text-mac-secondary">{formatTime(shown)}</span>
      <input
        type="range"
        aria-label="Position in the video"
        min={0}
        max={duration || 1}
        step={1}
        value={Math.min(shown, duration || 1)}
        disabled={!isHost || !duration}
        onChange={(event) => setScrub(Number(event.target.value))}
        onPointerUp={commitScrub}
        onKeyUp={commitScrub}
        onBlur={commitScrub}
        className="min-w-0 flex-1 accent-accent"
      />
      <span className="shrink-0 tabular-nums text-[11px] text-mac-secondary">{formatTime(duration)}</span>
      <IconButton label={player.muted ? "Unmute" : "Mute"} onClick={player.toggleMute}>
        {player.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </IconButton>
      <div className="[&>div]:w-20">
        <Slider label="Volume" value={player.muted ? 0 : player.volume} onChange={player.changeVolume} />
      </div>
    </div>
  );
}
