import type { Clock } from "./protocol";

/** Seconds into the video at server time `now`. */
export function positionAt(clock: Clock, now: number) {
  return clock.running ? clock.position + Math.max(0, now - clock.at) / 1000 : clock.position;
}

/** How far a player may be off before it is moved, in seconds. */
export const DRIFT_PLAYING = 1.2;
export const DRIFT_PAUSED = 0.5;

export function formatTime(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, "0");

  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
