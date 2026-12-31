"use client";

import { useState } from "react";
import { Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, SkipForward, Volume2, VolumeX } from "lucide-react";

import { IconButton, Slider, cn } from "../host";

import type { RoomSnapshot } from "../model/protocol";
import { formatTime } from "../model/sync";
import type { PlayerControls } from "../model/use-player";
import { ICON_BUTTON } from "./styles";

type TransportBarProps = {
  room: RoomSnapshot;
  canControl: boolean;
  player: PlayerControls;
  theater: { on: boolean; toggle: () => void };
  onToggle: () => void;
  onJump: (by: number) => void;
  onSeek: (position: number) => void;
  onNext: () => void;
};

export function TransportBar({ room, canControl, player, theater, onToggle, onJump, onSeek, onNext }: TransportBarProps) {
  const [scrub, setScrub] = useState<number | null>(null);
  const { time, duration } = player.progress;
  const shown = scrub ?? time;
  const playing = room.intent === "play";
  const silent = player.muted || player.soundBlocked;

  const commitScrub = () => {
    if (scrub !== null) {
      onSeek(scrub);
      setScrub(null);
    }
  };

  return (
    <div className="shrink-0 px-3 pb-2">
      <div className={cn("flex items-center gap-2", player.live && "invisible")}>
        <span className="shrink-0 text-[11px] tabular-nums text-mac-secondary">{formatTime(shown)}</span>
        <input
          type="range"
          aria-label="Position in the video"
          min={0}
          max={duration || 1}
          step={1}
          value={Math.min(shown, duration || 1)}
          disabled={!canControl || !duration}
          onChange={(event) => setScrub(Number(event.target.value))}
          onPointerUp={commitScrub}
          onKeyUp={commitScrub}
          onBlur={commitScrub}
          className="min-w-0 flex-1 accent-accent pointer-coarse:h-8"
        />
        <span className="shrink-0 text-[11px] tabular-nums text-mac-secondary">{formatTime(duration)}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex items-center gap-1">
          <IconButton label={silent ? "Unmute" : "Mute"} className={ICON_BUTTON} onClick={player.soundBlocked ? player.enableSound : player.toggleMute}>
            {silent ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </IconButton>
          {/* Phones set the volume with their own buttons. */}
          <div className="hidden @lg:block pointer-coarse:hidden [&>div]:w-20">
            <Slider label="Volume" value={silent ? 0 : player.volume} onChange={player.changeVolume} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canControl ? (
            <>
              <IconButton label="Back 10 seconds" className={ICON_BUTTON} disabled={player.live} onClick={() => onJump(-10)}>
                <RotateCcw className="h-5 w-5" />
              </IconButton>
              <button
                type="button"
                aria-label={playing ? "Pause for everyone" : "Play for everyone"}
                onClick={onToggle}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white shadow-control active:scale-95 focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:h-14 pointer-coarse:w-14"
              >
                {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
              </button>
              <IconButton label="Forward 10 seconds" className={ICON_BUTTON} disabled={player.live} onClick={() => onJump(10)}>
                <RotateCw className="h-5 w-5" />
              </IconButton>
            </>
          ) : (
            <span className="py-2 text-[11px] text-mac-tertiary">The host has the remote</span>
          )}
        </div>
        <div className="flex items-center justify-end gap-1">
          {canControl && room.queue.length ? (
            <IconButton label="Next in queue" className={ICON_BUTTON} onClick={onNext}>
              <SkipForward className="h-4 w-4" />
            </IconButton>
          ) : null}
          <IconButton label={theater.on ? "Exit full screen video" : "Full screen video"} className={ICON_BUTTON} onClick={theater.toggle}>
            {theater.on ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </IconButton>
        </div>
      </div>
    </div>
  );
}
