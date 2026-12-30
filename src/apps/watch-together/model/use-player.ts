"use client";

/** The YouTube player of one viewer, kept in step with the room. */
import { useCallback, useEffect, useRef, useState } from "react";

import { createSyncMemory, syncPlayer } from "./player-sync";
import type { RoomSnapshot, VideoStatus } from "./protocol";
import type { RoomClient } from "./room-client";
import { positionAt } from "./sync";
import { loadYouTubeApi, PLAYER_STATE, type YouTubePlayer } from "./youtube-player";

/** The player as the screen sees it: all of `usePlayer` but the element it goes into. */
export type PlayerControls = Omit<ReturnType<typeof usePlayer>, "mount">;

const TICK_MS = 250;

export function usePlayer(client: RoomClient, room: RoomSnapshot, isHost: boolean) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [player, setPlayer] = useState<YouTubePlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState({ time: 0, duration: 0 });
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(false);
  const memory = useRef(createSyncMemory());
  const video = useRef<VideoStatus>("ok");
  const latest = useRef({ room, ready, blocked, muted, volume });
  const { videoId } = room;

  useEffect(() => {
    latest.current = { room, ready, blocked, muted, volume };
  });

  useEffect(() => {
    if (!host) {
      return undefined;
    }

    let disposed = false;
    let created: YouTubePlayer | null = null;
    // YouTube replaces the element it is given, so give it one React doesn't own.
    const element = document.createElement("div");

    host.append(element);
    memory.current = createSyncMemory();
    video.current = "ok";

    /** A replacement player starts loud, so it gets this viewer's sound settings. */
    const restoreSound = () => {
      created?.setVolume(latest.current.volume);

      if (latest.current.muted) {
        created?.mute();
      }
    };

    void loadYouTubeApi()
      .then((api) => {
        if (disposed) {
          return;
        }

        created = new api.Player(element, {
          videoId,
          width: "100%",
          height: "100%",
          playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, origin: window.location.origin },
          events: {
            onReady: () => {
              if (!disposed) {
                restoreSound();
                setPlayer(created);
              }
            },
            onError: () => {
              if (!disposed) {
                setBlocked(true);
                setPlayer(created);
              }
            },
            onAutoplayBlocked: () => {
              if (!disposed) {
                setReady(false);
                setNotice("Your browser stopped the video from starting. Press Ready again.");
              }
            },
          },
        });
      })
      .catch(() => !disposed && setNotice("YouTube didn’t load. Check your connection and try again."));

    return () => {
      disposed = true;
      created?.destroy();
      host.replaceChildren();
      setPlayer(null);
      setBlocked(false);
    };
  }, [host, videoId, attempt]);

  useEffect(() => {
    const tick = () => {
      const { room, ready, blocked, muted } = latest.current;

      if (blocked) {
        client.report(ready, "blocked");
        return;
      }

      if (!player) {
        client.report(ready, video.current);
        return;
      }

      const time = player.getCurrentTime() || 0;
      const duration = player.getDuration() || 0;

      setProgress((value) =>
        Math.abs(value.time - time) < 0.2 && value.duration === duration ? value : { time, duration },
      );

      if (ready) {
        video.current = syncPlayer(memory.current, {
          player,
          room,
          serverNow: client.serverNow(),
          now: Date.now(),
          reported: video.current,
          muted,
        });
      } else if (player.getPlayerState() === PLAYER_STATE.playing) {
        player.pauseVideo();
      }

      client.report(ready, video.current);

      // The film ran out: stop the room at its end.
      if (isHost && duration && room.clock.running && positionAt(room.clock, client.serverNow()) >= duration) {
        void client.control({ type: "pause", position: duration }).catch(() => {});
      }
    };
    const timer = window.setInterval(tick, TICK_MS);

    return () => window.clearInterval(timer);
  }, [client, player, isHost]);

  /** Must run inside a click, which is what lets the browser play with sound. */
  const becomeReady = useCallback(() => {
    player?.playVideo();
    memory.current = createSyncMemory();
    video.current = latest.current.room.intent === "play" ? "buffering" : "ok";
    setNotice(null);
    setReady(true);
  }, [player]);

  // The host made the room to watch in it. They only press Ready if the browser blocks playback.
  const hostStarted = useRef(false);

  useEffect(() => {
    if (isHost && player && !hostStarted.current) {
      hostStarted.current = true;
      setReady(true);
    }
  }, [isHost, player]);

  return {
    mount: setHost,
    loaded: Boolean(player),
    ready,
    blocked,
    notice,
    progress,
    volume,
    muted,
    becomeReady,
    /** For the host's play button: starts inside the click, before the room answers. */
    prime() {
      if (!latest.current.ready) {
        becomeReady();
      }

      player?.playVideo();
    },
    retry: () => {
      setNotice(null);
      setAttempt((value) => value + 1);
    },
    changeVolume(next: number) {
      setVolume(next);
      setMuted(next === 0);
      player?.setVolume(next);

      if (next === 0) {
        player?.mute();
      } else {
        player?.unMute();
      }
    },
    toggleMute() {
      setMuted(!muted);

      if (muted) {
        player?.unMute();
      } else {
        player?.mute();
      }
    },
  };
}
