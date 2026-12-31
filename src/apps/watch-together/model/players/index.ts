import type { Media, MediaKind } from "../media";
import { createTwitchPlayer } from "./twitch";
import type { CreatePlayer, MediaPlayer, PlayerEvents } from "./types";
import { createVideoPlayer } from "./video";
import { createVimeoPlayer } from "./vimeo";
import { createYouTubePlayer } from "./youtube";

export type { MediaPlayer, PlayerEvents, PlayerState } from "./types";

const PLAYERS: Record<MediaKind, CreatePlayer> = {
  youtube: createYouTubePlayer,
  vimeo: createVimeoPlayer,
  twitch: createTwitchPlayer,
  file: createVideoPlayer,
  local: createVideoPlayer,
};

/** `source` is the media's id, or for a local file the address of the copy this viewer picked. */
export function createPlayer(media: Media, source: string, element: HTMLElement, events: PlayerEvents): Promise<MediaPlayer> {
  return PLAYERS[media.kind](element, source, events);
}
