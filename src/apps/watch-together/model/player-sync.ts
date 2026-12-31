/**
 * Keeps one player in step with the room. Called a few times a second with what the player
 * and the room say now; it moves the player and returns what to tell the room.
 */
import type { RoomSnapshot, VideoStatus } from "./protocol";
import { DRIFT_PAUSED, DRIFT_PLAYING, positionAt } from "./sync";
import type { MediaPlayer } from "./players/types";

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
  player: MediaPlayer;
  room: RoomSnapshot;
  serverNow: number;
  now: number;
  /** What was last told to the room. */
  reported: VideoStatus;
  muted: boolean;
};

export function syncPlayer(memory: SyncMemory, input: SyncInput): VideoStatus {
  const { player, room, serverNow, now, muted } = input;
  const state = player.state();
  const time = player.time();
  const duration = player.duration();
  const expected = positionAt(room.clock, serverNow);
  const target = duration ? Math.min(expected, duration) : expected;
  const finished = duration > 0 && expected >= duration - 0.5;
  const running = room.clock.running && serverNow >= room.clock.at;
  const held = room.intent === "play" && room.waitingFor.length > 0;

  if (player.live) {
    if (room.intent === "play" && !held) {
      if (state !== "playing" && state !== "buffering") {
        player.play();
      }

      return state === "playing" ? "ok" : "buffering";
    }

    if (state === "playing") {
      player.pause();
    }

    return "ok";
  }

  if (time !== memory.lastTime) {
    memory.lastTime = time;
    memory.movedAt = now;
  }

  const stalled = state === "playing" && now - memory.movedAt > STALL_MS;
  const flowing = state === "playing" && !stalled;

  memory.hasPlayed ||= flowing && time > 0;

  const seek = (to: number) => {
    memory.seekedAt = now;
    memory.movedAt = now;
    player.seek(to);
  };
  const stopCatchingUp = () => {
    if (memory.catchingUp) {
      memory.catchingUp = false;

      if (!muted) {
        player.unmute();
      }
    }
  };

  // The room waits for this player: let it load by playing without sound until it moves.
  if (held && input.reported === "buffering") {
    if (flowing) {
      stopCatchingUp();
      player.pause();
      seek(target);
      return "ok";
    }

    if (!memory.catchingUp) {
      memory.catchingUp = true;
      player.mute();
      seek(target);
    }

    player.play();
    return "buffering";
  }

  stopCatchingUp();

  if (running && !finished) {
    memory.target = null;

    if (state !== "playing" && state !== "buffering") {
      player.play();
    }

    if (Math.abs(time - target) > DRIFT_PLAYING && now - memory.seekedAt > SEEK_COOLDOWN_MS) {
      seek(target);
    }

    return flowing ? "ok" : "buffering";
  }

  // About to start, and this player is still loading: it hasn't recovered, so don't say it has.
  if (room.intent === "play" && !held && input.reported === "buffering" && state === "buffering") {
    return "buffering";
  }

  // Stopped: hold the same frame as everyone else. Seeking can start playback, so pause after.
  const moved = memory.target === null || Math.abs(memory.target - target) > DRIFT_PAUSED;

  if (moved || (Math.abs(time - target) > DRIFT_PAUSED && now - memory.seekedAt > SEEK_COOLDOWN_MS)) {
    memory.target = target;

    // A video that hasn't started is already at its first frame.
    if (target > DRIFT_PAUSED || (state !== "unstarted")) {
      seek(target);
    }
  }

  if (state === "playing" || state === "buffering") {
    player.pause();
  }

  // Waiting stopped isn't buffering, except for someone who has yet to load a playing room.
  return room.intent === "play" && !memory.hasPlayed ? "buffering" : "ok";
}
