/** The part of YouTube's IFrame Player API that Watch Together uses. */
export type YouTubePlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  mute(): void;
  unMute(): void;
  setVolume(volume: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  cueVideoById(videoId: string, startSeconds?: number): void;
  destroy(): void;
};

export const PLAYER_STATE = { unstarted: -1, ended: 0, playing: 1, paused: 2, buffering: 3, cued: 5 } as const;

type PlayerOptions = {
  videoId: string;
  width: string;
  height: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady: () => void;
    onError: (event: { data: number }) => void;
    onAutoplayBlocked: () => void;
  };
};

type YouTubeApi = { Player: new (element: HTMLElement, options: PlayerOptions) => YouTubePlayer };

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const SCRIPT = "https://www.youtube.com/iframe_api";
let loading: Promise<YouTubeApi> | null = null;

export function loadYouTubeApi(): Promise<YouTubeApi> {
  loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    if (window.YT?.Player) {
      resolve(window.YT);
      return;
    }

    const script = document.createElement("script");
    const fail = () => {
      loading = null;
      script.remove();
      reject(new Error("YouTube didn't load."));
    };
    const timeout = window.setTimeout(fail, 15_000);

    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      resolve(window.YT as YouTubeApi);
    };
    script.src = SCRIPT;
    script.onerror = () => {
      window.clearTimeout(timeout);
      fail();
    };
    document.head.append(script);
  });

  return loading;
}
