/** Vimeo, through its official Player library. Its getters are async, so what it says is kept here. */
import type { CreatePlayer, PlayerState } from "./types";

export const createVimeoPlayer: CreatePlayer = async (element, id, events) => {
  const { default: Player } = await import("@vimeo/player");
  const [video, unlisted] = id.split("/");
  // Built here: given a link, the library first asks vimeo.com how to embed it, which the page's CSP forbids.
  const frame = document.createElement("iframe");
  const query = new URLSearchParams({ controls: "0", keyboard: "0", playsinline: "1", ...(unlisted ? { h: unlisted } : {}) });
  frame.src = `https://player.vimeo.com/video/${video}?${query}`;
  frame.allow = "autoplay; fullscreen; picture-in-picture";
  frame.style.width = frame.style.height = "100%";
  element.replaceChildren(frame);
  const player = new Player(frame);
  let state: PlayerState = "unstarted";
  let time = 0;
  let duration = 0;
  let title = "";
  const ignore = () => {};
  const set = (next: PlayerState) => () => {
    state = next;
  };

  player.on("timeupdate", (data: { seconds: number; duration: number }) => {
    time = data.seconds;
    duration = data.duration;
  });
  player.on("seeked", (data: { seconds: number }) => {
    time = data.seconds;
  });
  player.on("playing", set("playing"));
  player.on("pause", set("paused"));
  player.on("ended", set("ended"));
  player.on("bufferstart", set("buffering"));
  player.on("bufferend", () => {
    void player.getPaused().then((paused) => (state = paused ? "paused" : "playing"), ignore);
  });
  player.on("error", (error: { name?: string }) => {
    // Other errors are from single calls, such as a seek before the video is known.
    if (error.name === "PrivacyError" || error.name === "NotFoundError") {
      events.onBlocked();
    }
  });
  void player.ready().then(async () => {
    duration = await player.getDuration().catch(() => 0);
    title = await player.getVideoTitle().catch(() => "");
    events.onReady();
  }, events.onBlocked);

  return {
    live: false,
    play: () =>
      void player.play().catch((error: Error) => {
        if (error.name === "NotAllowedError") {
          events.onAutoplayBlocked();
        }
      }),
    pause: () => void player.pause().catch(ignore),
    seek: (seconds) => {
      time = seconds;
      void player.setCurrentTime(seconds).catch(ignore);
    },
    mute: () => void player.setMuted(true).catch(ignore),
    unmute: () => void player.setMuted(false).catch(ignore),
    setVolume: (volume) => void player.setVolume(volume / 100).catch(ignore),
    time: () => time,
    duration: () => duration,
    state: () => state,
    title: () => title,
    destroy: () => void player.destroy().catch(ignore).finally(() => frame.remove()),
  };
};
