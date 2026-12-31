"use client";

import { useEffect, useState } from "react";
import { Minimize, Pause, Play, Users, Volume2 } from "lucide-react";

import { cn } from "../host";

import type { RoomSnapshot } from "../model/protocol";
import type { PlayerControls } from "../model/use-player";
import { statusText } from "./status-text";

type TheaterControlProps = {
  room: RoomSnapshot;
  me: string;
  connected: boolean;
  canControl: boolean;
  player: PlayerControls;
  failed: string | null;
  onToggle: () => void;
  onSkip: () => void;
  onExit: () => void;
};

const OPEN_MS = 4000;
const ROUND =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-white/20 focus-visible:outline-2 focus-visible:outline-accent";

/**
 * All that sits on the video in full screen: one small button in the corner that opens into
 * play or pause, how the group is doing, and the way out. A tap on the video opens it too.
 */
export function TheaterControl({ room, me, connected, canControl, player, failed, onToggle, onSkip, onExit }: TheaterControlProps) {
  const [tapped, setTapped] = useState(false);
  const playing = room.intent === "play";
  const others = room.waitingFor.some((id) => id !== me);
  const here = room.viewers.filter((viewer) => viewer.online).length;
  // It stays open while someone has to know or do something.
  const held = !connected || Boolean(failed) || room.waitingFor.length > 0 || player.soundBlocked;
  const open = tapped || held;

  useEffect(() => {
    if (!tapped) {
      return;
    }

    const timer = window.setTimeout(() => setTapped(false), OPEN_MS);

    return () => window.clearTimeout(timer);
  }, [tapped, playing]);

  return (
    <>
      {/* Keeps taps off the site's own player, whose buttons would pause only for you. */}
      <div aria-hidden="true" className="absolute inset-0" onClick={() => setTapped((now) => !now)} />
      <div
        className={cn(
          "absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] flex max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-full bg-black/60 text-white backdrop-blur-md",
          open ? "p-1" : "opacity-60",
        )}
      >
        {open ? (
          <>
            {canControl ? (
              <button type="button" aria-label={playing ? "Pause for everyone" : "Play for everyone"} className={ROUND} onClick={onToggle}>
                {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
              </button>
            ) : null}
            <p role="status" className="min-w-0 px-2 text-[13px] leading-tight">
              <span className="block">{statusText({ room, me, connected, canControl, player, failed })}</span>
              <span className="block text-[11px] text-white/70">{here} watching</span>
            </p>
            {player.soundBlocked ? (
              <button type="button" aria-label="Turn on sound" className={ROUND} onClick={player.enableSound}>
                <Volume2 className="h-5 w-5" />
              </button>
            ) : null}
            {canControl && others ? (
              <button type="button" className="h-11 shrink-0 rounded-full bg-white/20 px-3 text-[13px]" onClick={onSkip}>
                Continue Without Them
              </button>
            ) : null}
            <button type="button" aria-label="Exit full screen video" className={ROUND} onClick={onExit}>
              <Minimize className="h-5 w-5" />
            </button>
          </>
        ) : (
          <button
            type="button"
            aria-label={`Video controls, ${here} watching`}
            className={cn(ROUND, "w-auto gap-1 px-3 text-[13px] tabular-nums")}
            onClick={() => setTapped(true)}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            {here}
          </button>
        )}
      </div>
    </>
  );
}
