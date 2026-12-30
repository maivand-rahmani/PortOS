/**
 * Keeps one player in step with the room. Called a few times a second with what the player
 * and the room say now; it moves the player and returns what to tell the room.
 */
import type { RoomSnapshot, VideoStatus } from "./protocol";
import { DRIFT_PAUSED, DRIFT_PLAYING, positionAt } from "./sync";
import { PLAYER_STATE, type YouTubePlayer } from "./youtube-player";

/** After moving a player, give it this long before moving it again. */
const SEEK_COOLDOWN_MS = 3000;
/** A "playing" player whose time hasn't moved for this long is buffering. */
const STALL_MS = 1500;

export type SyncMemory = {
  lastTime: number;
  movedAt: number;
  seekedAt: number;
  target: number | null;
  catchingUp: boolean;
  /** The video has moved in this player at least once. */
  hasPlayed: boolean;
};

export const createSyncMemory = (): SyncMemory => ({
  lastTime: -1,
  movedAt: 0,
  seekedAt: 0,
  target: null,
  catchingUp: false,
  hasPlayed: false,
});

type SyncInput = {
  player: YouTubePlayer;
  room: RoomSnapshot;
  serverNow: number;
  now: number;
  /** What was last told to the room. */
  reported: VideoStatus;
  muted: boolean;
};

export function syncPlayer(memory: SyncMemory, input: SyncInput): VideoStatus {
  const { player, room, serverNow, now, muted } = input;
  const state = player.getPlayerState();
  const time = player.getCurrentTime() || 0;
  const duration = player.getDuration() || 0;
  const expected = positionAt(room.clock, serverNow);
  const target = duration ? Math.min(expected, duration) : expected;
  const finished = duration > 0 && expected >= duration - 0.5;
  const running = room.clock.running && serverNow >= room.clock.at;
  const held = room.intent === "play" && room.waitingFor.length > 0;

  if (time !== memory.lastTime) {
    memory.lastTime = time;
    memory.movedAt = now;
  }

  const stalled = state === PLAYER_STATE.playing && now - memory.movedAt > STALL_MS;
  const flowing = state === PLAYER_STATE.playing && !stalled;

  memory.hasPlayed ||= flowing && time > 0;

  const seek = (to: number) => {
    memory.seekedAt = now;
    memory.movedAt = now;
    player.seekTo(to, true);
  };
  const stopCatchingUp = () => {
    if (memory.catchingUp) {
      memory.catchingUp = false;

      if (!muted) {
        player.unMute();
      }
    }
  };

  // The room waits for this player: let it load by playing without sound until it moves.
  if (held && input.reported === "buffering") {
    if (flowing) {
      stopCatchingUp();
      player.pauseVideo();
      seek(target);
      return "ok";
    }

    if (!memory.catchingUp) {
      memory.catchingUp = true;
      player.mute();
      seek(target);
    }

    player.playVideo();
    return "buffering";
  }

  stopCatchingUp();

  if (running && !finished) {
    memory.target = null;

    if (state !== PLAYER_STATE.playing && state !== PLAYER_STATE.buffering) {
      player.playVideo();
    }

    if (Math.abs(time - target) > DRIFT_PLAYING && now - memory.seekedAt > SEEK_COOLDOWN_MS) {
      seek(target);
    }

    return flowing ? "ok" : "buffering";
  }

  // About to start, and this player is still loading: it hasn't recovered, so don't say it has.
  if (room.intent === "play" && !held && input.reported === "buffering" && state === PLAYER_STATE.buffering) {
    return "buffering";
  }

  // Stopped: hold the same frame as everyone else. Seeking can start playback, so pause after.
  const moved = memory.target === null || Math.abs(memory.target - target) > DRIFT_PAUSED;

  if (moved || (Math.abs(time - target) > DRIFT_PAUSED && now - memory.seekedAt > SEEK_COOLDOWN_MS)) {
    memory.target = target;

    // A video that hasn't started is already at its first frame.
    if (target > DRIFT_PAUSED || (state !== PLAYER_STATE.cued && state !== PLAYER_STATE.unstarted)) {
      seek(target);
    }
  }

  if (state === PLAYER_STATE.playing || state === PLAYER_STATE.buffering) {
    player.pauseVideo();
  }

  // Waiting stopped isn't buffering, except for someone who has yet to load a playing room.
  return room.intent === "play" && !memory.hasPlayed ? "buffering" : "ok";
}
