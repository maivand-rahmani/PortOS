/** One way to drive every source's player, so that keeping in step is written once. */

export type PlayerState = "unstarted" | "playing" | "paused" | "buffering" | "ended";

export type MediaPlayer = {
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  mute(): void;
  unmute(): void;
  /** 0 to 100. */
  setVolume(volume: number): void;
  time(): number;
  duration(): number;
  state(): PlayerState;
  title(): string;
  /** A live stream has no positions to keep in step: only play and pause. */
  live: boolean;
  destroy(): void;
};

export type PlayerEvents = {
  onReady: () => void;
  /** This video can't be played here. */
  onBlocked: () => void;
  onAutoplayBlocked: () => void;
};

/** Puts a player into `element`. Rejects when the player itself can't be loaded. */
export type CreatePlayer = (element: HTMLElement, id: string, events: PlayerEvents) => Promise<MediaPlayer>;
