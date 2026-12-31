/** What the room server and every viewer agree on. */
import type { Media } from "./media";

/** How long one person may buffer before the room waits for them. */
export const GRACE_MS = 2000;
/** How long without a word from someone before they count as disconnected. */
export const OFFLINE_MS = 14_000;
/** The server pings this often; viewers answer, which is how they are known to be there. */
export const PING_MS = 4000;
/** Room codes leave out letters and digits that look alike. */
export const ROOM_CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const ROOM_CODE_LENGTH = 6;
export const MAX_MESSAGE_LENGTH = 300;
export const MAX_QUEUE = 30;
export const REACTIONS = ["❤️", "😂", "😮", "👏", "🔥", "😢"] as const;

/** A play or seek starts this far ahead, so that everyone can start together. */
export const START_LEAD_MS = 600;

export const API_PATH = "/api/apps/watch-together";

export type VideoStatus = "ok" | "buffering" | "blocked";

/** Where the video is. While `running`, it moves on from `position` at time `at`. */
export type Clock = { position: number; at: number; running: boolean };

/** What the host wants. A room that waits for someone still wants to play. */
export type Intent = "play" | "pause";

export type ViewerSnapshot = {
  id: string;
  name: string;
  isHost: boolean;
  ready: boolean;
  video: VideoStatus;
  online: boolean;
  /** Has played along at least once, so the room waits for them. */
  synced: boolean;
  /** The host chose to continue without them. */
  skipped: boolean;
  /** Their phone is locked or they switched to another app. */
  away: boolean;
};

export type ChatMessage = {
  id: number;
  /** "notice" is the room speaking: someone joined, or changed the video. */
  kind: "text" | "reaction" | "notice";
  viewerId: string;
  name: string;
  text: string;
};

/** `addedBy` is only a label. Who may take it back goes by `viewerId`. */
export type QueueItem = { id: number; media: Media; viewerId: string; addedBy: string };

export type RoomSnapshot = {
  id: string;
  version: number;
  media: Media;
  /** Changes each time a video is put on, even the same one again. */
  playback: number;
  intent: Intent;
  clock: Clock;
  viewers: ViewerSnapshot[];
  /** Who the room is paused for. */
  waitingFor: string[];
  /** Guests may play, pause, seek and change the video too. */
  sharedControl: boolean;
  queue: QueueItem[];
  messages: ChatMessage[];
};

export type Membership = { roomId: string; viewerId: string; token: string };

export type HostCommand =
  | { type: "play" }
  | { type: "pause"; position?: number }
  | { type: "seek"; position: number }
  | { type: "skip" }
  | { type: "load"; media: Media }
  /** Plays a queued video, the first one unless told which. `after` guards against two "video ended" at once. */
  | { type: "next"; itemId?: number; after?: number }
  | { type: "share"; on: boolean };

export type RoomRequest =
  | { type: "create"; media: Media; name: string }
  | { type: "join"; roomId: string; name: string; viewerId?: string; token?: string }
  | ({ type: "status"; ready: boolean; video: VideoStatus; away?: boolean } & Membership)
  | ({ type: "say"; kind: "text" | "reaction"; text: string } & Membership)
  | ({ type: "queue"; add?: Media; remove?: number } & Membership)
  | ({ type: "rename"; name: string } & Membership)
  | ({ type: "control"; command: HostCommand } & Membership)
  /** "away" is a reload or closed tab, "leave" is closing the window. */
  | ({ type: "leave"; kind: "away" | "leave" } & Membership);

export type RoomReply = { room: RoomSnapshot; serverNow: number; member?: Membership };
export type RoomFailure = { error: string; code: "missing" | "forbidden" | "full" | "invalid" | "unavailable" };
