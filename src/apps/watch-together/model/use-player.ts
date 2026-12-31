"use client";

/** The YouTube player of one viewer, kept in step with the room. */
import { useCallback, useEffect, useRef, useState } from "react";

import { localFile, keepCopy } from "./local-files";
import { mediaKey, mediaLabel } from "./media";
import { createSyncMemory, syncPlayer } from "./player-sync";
import { createPlayer, type MediaPlayer } from "./players";
import type { RoomSnapshot, VideoStatus } from "./protocol";
import type { RoomClient } from "./room-client";
import { positionAt } from "./sync";
import { isTouchDevice } from "./touch";

/** The player as the screen sees it: all of `usePlayer` but the element it goes into. */
export type PlayerControls = Omit<ReturnType<typeof usePlayer>, "mount">;

const TICK_MS = 250;

export function usePlayer(client: RoomClient, room: RoomSnapshot, isHost: boolean, canControl: boolean) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [player, setPlayer] = useState<MediaPlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState({ time: 0, duration: 0 });
  const [title, setTitle] = useState("");
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(false);
  /** The browser only let the video start without sound. */
  const [soundBlocked, setSoundBlocked] = useState(false);
  const memory = useRef(createSyncMemory());
  const video = useRef<VideoStatus>("ok");
  const latest = useRef({ room, ready, blocked, muted, volume, soundBlocked, canControl });
  const { media } = room;
  const key = mediaKey(media);
  /** Goes up when a viewer picks their copy of a local file. */
  const [picks, setPicks] = useState(0);
  const needsFile = media.kind === "local" && !localFile(media);

  useEffect(() => {
    latest.current = { room, ready, blocked, muted, volume, soundBlocked, canControl };
  });

  useEffect(() => {
    const media = latest.current.room.media;
    const file = media.kind === "local" ? localFile(media) : null;

    if (!host || (media.kind === "local" && !file)) {
      return undefined;
    }

    let disposed = false;
    let created: MediaPlayer | null = null;
    // A source may replace the element it is given, so give it one React doesn't own.
    const element = document.createElement("div");
    const address = file ? URL.createObjectURL(file) : "";

    element.className = "h-full w-full";
    host.append(element);
    memory.current = createSyncMemory();
    video.current = "ok";

    /** A replacement player starts loud, so it gets this viewer's sound settings. */
    const restoreSound = () => {
      created?.setVolume(latest.current.volume);

      if (latest.current.muted || latest.current.soundBlocked) {
        created?.mute();
      }
    };
    let loaded = false;
    // A player can be ready before the function that makes it has returned.
    const announce = () => {
      if (!disposed && created && loaded) {
        restoreSound();
        setPlayer(created);
      }
    };

    void createPlayer(media, file ? address : media.id, element, {
      onReady: () => {
        loaded = true;
        announce();
      },
      onBlocked: () => {
        if (!disposed) {
          setBlocked(true);
          loaded = true;
          announce();
        }
      },
      onAutoplayBlocked: () => {
        if (disposed) {
          return;
        }

        // Phones often refuse sound that no tap asked for. Watching muted keeps them in step.
        if (!latest.current.soundBlocked) {
          latest.current = { ...latest.current, soundBlocked: true };
          setSoundBlocked(true);
          created?.mute();
          created?.play();
          return;
        }

        setReady(false);
        setNotice("Your browser stopped the video from starting. Tap Watch again.");
      },
    })
      .then((player) => {
        if (disposed) {
          player.destroy();
          return;
        }

        created = player;
        announce();
      })
      .catch(() => !disposed && setNotice("The player didn’t load. Check your connection and try again."));

    return () => {
      disposed = true;
      created?.destroy();
      host.replaceChildren();

      if (address) {
        URL.revokeObjectURL(address);
      }

      setPlayer(null);
      setBlocked(false);
      setProgress({ time: 0, duration: 0 });
    };
  }, [host, key, attempt, picks]);

  useEffect(() => {
    const tick = () => {
      const { room, ready, blocked, muted, soundBlocked, canControl } = latest.current;
      // A locked phone stops the video by itself. The room shouldn't wait for it.
      const away = document.hidden && isTouchDevice();

      if (blocked) {
        client.report(ready, "blocked", away);
        return;
      }

      if (!player) {
        client.report(ready, video.current, away);
        return;
      }

      const time = player.time();
      const duration = player.duration();

      setProgress((value) =>
        Math.abs(value.time - time) < 0.2 && value.duration === duration ? value : { time, duration },
      );
      setTitle(player.title());

      if (away) {
        client.report(ready, "ok", true);
        return;
      }

      if (ready) {
        video.current = syncPlayer(memory.current, {
          player,
          room,
          serverNow: client.serverNow(),
          now: Date.now(),
          reported: video.current,
          muted: muted || soundBlocked,
        });
      } else if (player.state() === "playing") {
        player.pause();
      }

      client.report(ready, video.current, false);

      // The film ran out: play what's queued, or stop the room at its end.
      if (canControl && duration && room.clock.running && positionAt(room.clock, client.serverNow()) >= duration) {
        if (room.queue.length) {
          void client.control({ type: "next", after: mediaKey(room.media) }).catch(() => {});
        } else if (isHost) {
          void client.control({ type: "pause", position: duration }).catch(() => {});
        }
      }
    };
    const timer = window.setInterval(tick, TICK_MS);

    // Say so the moment the phone is locked, before its timers stop.
    document.addEventListener("visibilitychange", tick);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [client, player, isHost]);

  /** Must run inside a tap or click, which is what lets the browser play with sound. */
  const becomeReady = useCallback(() => {
    player?.play();
    memory.current = createSyncMemory();
    video.current = latest.current.room.intent === "play" ? "buffering" : "ok";
    setNotice(null);
    setReady(true);
  }, [player]);

  // The host made the room to watch in it. They only press Watch if the browser blocks playback.
  const hostStarted = useRef(false);

  useEffect(() => {
    if (isHost && player && !hostStarted.current) {
      hostStarted.current = true;
      setReady(true);
    }
  }, [isHost, player]);

  const mute = (next: boolean) => {
    setMuted(next);

    if (next) {
      player?.mute();
    } else {
      player?.unmute();
    }
  };

  return {
    mount: setHost,
    loaded: Boolean(player),
    live: player?.live ?? false,
    needsFile,
    pickFile(file: File) {
      keepCopy(room.media, file);
      setPicks((value) => value + 1);
    },
    ready,
    blocked,
    notice,
    progress,
    title: title || mediaLabel(media),
    volume,
    muted,
    soundBlocked,
    becomeReady,
    /** For the play button: starts inside the tap, before the room answers. */
    prime() {
      if (!latest.current.ready) {
        becomeReady();
      }

      player?.play();
    },
    enableSound() {
      setSoundBlocked(false);
      mute(false);
      player?.play();
    },
    retry: () => {
      setNotice(null);
      setAttempt((value) => value + 1);
    },
    changeVolume(next: number) {
      setVolume(next);
      player?.setVolume(next);
      mute(next === 0);
    },
    toggleMute: () => mute(!muted),
  };
}
