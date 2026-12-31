/** What the room server and every viewer agree on. */

/** How long one person may buffer before the room waits for them. */
export const GRACE_MS = 2000;
/** How long without a word from someone before they count as disconnected. */
export const OFFLINE_MS = 14_000;
/** The server pings this often; viewers answer, which is how they are known to be there. */
export const PING_MS = 4000;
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
};

export type RoomSnapshot = {
  id: string;
  version: number;
  videoId: string;
  intent: Intent;
  clock: Clock;
  viewers: ViewerSnapshot[];
  /** Who the room is paused for. */
  waitingFor: string[];
};

export type Membership = { roomId: string; viewerId: string; token: string };

export type HostCommand =
  | { type: "play" }
  | { type: "pause"; position?: number }
  | { type: "seek"; position: number }
  | { type: "skip" }
  | { type: "load"; videoId: string };

export type RoomRequest =
  | { type: "create"; videoId: string; name: string }
  | { type: "join"; roomId: string; name: string; viewerId?: string; token?: string }
  | ({ type: "status"; ready: boolean; video: VideoStatus } & Membership)
  | ({ type: "control"; command: HostCommand } & Membership)
  /** "away" is a reload or closed tab, "leave" is closing the window. */
  | ({ type: "leave"; kind: "away" | "leave" } & Membership);

export type RoomReply = { room: RoomSnapshot; serverNow: number; member?: Membership };
export type RoomFailure = { error: string; code: "missing" | "forbidden" | "full" | "invalid" | "unavailable" };
