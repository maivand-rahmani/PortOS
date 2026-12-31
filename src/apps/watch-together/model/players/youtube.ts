/** YouTube, through its IFrame Player API. */
import { loadScript } from "./script";
import type { CreatePlayer, PlayerState } from "./types";

type YouTubeInstance = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  mute(): void;
  unMute(): void;
  setVolume(volume: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getVideoData?(): { title?: string };
  destroy(): void;
};

type PlayerOptions = {
  videoId: string;
  width: string;
  height: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady: () => void;
    onError: () => void;
    onAutoplayBlocked: () => void;
  };
};

type YouTubeApi = { Player: new (element: HTMLElement, options: PlayerOptions) => YouTubeInstance };

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const STATES: Record<number, PlayerState> = { 0: "ended", 1: "playing", 2: "paused", 3: "buffering" };

export const createYouTubePlayer: CreatePlayer = async (element, videoId, events) => {
  if (!window.YT?.Player) {
    await loadScript("https://www.youtube.com/iframe_api", (done) => {
      window.onYouTubeIframeAPIReady = done;
    });
  }

  const api = window.YT!;
  const player = new api.Player(element, {
    videoId,
    width: "100%",
    height: "100%",
    playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, origin: window.location.origin },
    events: {
      onReady: events.onReady,
      onError: events.onBlocked,
      onAutoplayBlocked: events.onAutoplayBlocked,
    },
  });

  return {
    live: false,
    play: () => player.playVideo(),
    pause: () => player.pauseVideo(),
    seek: (seconds) => player.seekTo(seconds, true),
    mute: () => player.mute(),
    unmute: () => player.unMute(),
    setVolume: (volume) => player.setVolume(volume),
    time: () => player.getCurrentTime() || 0,
    duration: () => player.getDuration() || 0,
    // "Cued" and "unstarted" both mean that nothing has played yet.
    state: () => STATES[player.getPlayerState()] ?? "unstarted",
    title: () => player.getVideoData?.().title ?? "",
    destroy: () => player.destroy(),
  };
};
