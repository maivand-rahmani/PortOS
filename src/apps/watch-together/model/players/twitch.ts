/** Twitch, through its embed library: past broadcasts ("v123") and live channels. */
import { isBroadcast } from "../media";
import { loadScript } from "./script";
import type { CreatePlayer, PlayerState } from "./types";

type TwitchInstance = {
  addEventListener(event: string, listener: () => void): void;
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  setMuted(muted: boolean): void;
  setVolume(volume: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy?(): void;
};

type TwitchPlayer = {
  new (element: HTMLElement, options: Record<string, unknown>): TwitchInstance;
  READY: string;
  PLAYING: string;
  PAUSE: string;
  ENDED: string;
  OFFLINE: string;
  PLAYBACK_BLOCKED: string;
};

declare global {
  interface Window {
    Twitch?: { Player: TwitchPlayer };
  }
}

export const createTwitchPlayer: CreatePlayer = async (element, id, events) => {
  if (!window.Twitch?.Player) {
    // The script is ready as soon as it has run, so wait for its load.
    await loadScript("https://player.twitch.tv/js/embed/v1.js", (done) => {
      const check = window.setInterval(() => {
        if (window.Twitch?.Player) {
          window.clearInterval(check);
          done();
        }
      }, 100);
    });
  }

  const Player = window.Twitch!.Player;
  const live = !isBroadcast(id);
  const player = new Player(element, {
    ...(live ? { channel: id } : { video: id.slice(1) }),
    width: "100%",
    height: "100%",
    autoplay: false,
    controls: false,
    parent: [window.location.hostname],
  });
  let state: PlayerState = "unstarted";
  const set = (next: PlayerState) => () => {
    state = next;
  };

  player.addEventListener(Player.READY, events.onReady);
  player.addEventListener(Player.PLAYING, set("playing"));
  player.addEventListener(Player.PAUSE, set("paused"));
  player.addEventListener(Player.ENDED, set("ended"));
  player.addEventListener(Player.OFFLINE, events.onBlocked);
  player.addEventListener(Player.PLAYBACK_BLOCKED, events.onAutoplayBlocked);

  return {
    live,
    play: () => player.play(),
    pause: () => player.pause(),
    seek: (seconds) => !live && player.seek(seconds),
    mute: () => player.setMuted(true),
    unmute: () => player.setMuted(false),
    setVolume: (volume) => player.setVolume(volume / 100),
    time: () => player.getCurrentTime() || 0,
    duration: () => (live ? 0 : player.getDuration() || 0),
    state: () => state,
    title: () => "",
    destroy: () => {
      player.destroy?.();
      element.replaceChildren();
    },
  };
};
