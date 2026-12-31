import type { RoomSnapshot } from "../model/protocol";
import type { PlayerControls } from "../model/use-player";

type StatusInput = {
  room: RoomSnapshot;
  me: string;
  connected: boolean;
  canControl: boolean;
  player: PlayerControls;
  failed: string | null;
};

const names = (list: string[]) => new Intl.ListFormat("en").format(list);

/** Why the video is, or isn't, playing, in one sentence. */
export function statusText({ room, me, connected, canControl, player, failed }: StatusInput): string {
  const waiting = room.viewers.filter((viewer) => room.waitingFor.includes(viewer.id));
  const waitingNames = waiting.map((viewer) => (viewer.id === me ? "you" : viewer.name));
  const host = room.viewers.find((viewer) => viewer.isHost);

  if (!connected) {
    return "Reconnecting…";
  }

  if (player.blocked) {
    return canControl
      ? "This can’t be played here. Choose another one."
      : "This can’t be played here. The others carry on without you.";
  }

  if (failed || player.notice) {
    return failed ?? player.notice ?? "";
  }

  if (waiting.length) {
    return `Paused: waiting for ${names(waitingNames)} to finish buffering.`;
  }

  if (!player.ready) {
    return room.intent === "play" ? "They’ve already started." : "Ready when you are.";
  }

  if (player.soundBlocked) {
    return "Your browser started the video without sound.";
  }

  if (host && !host.online) {
    return "The host is disconnected.";
  }

  if (host?.away) {
    return "The host stepped away.";
  }

  if (host?.video === "blocked") {
    return "The host can’t play this video.";
  }

  if (room.intent === "pause") {
    return canControl ? "Paused." : "Paused by the host.";
  }

  return "Playing in sync.";
}
