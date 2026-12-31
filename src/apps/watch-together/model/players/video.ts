/** A video file, from the web or from the viewer's own device, in the browser's own player. */
import type { CreatePlayer, PlayerState } from "./types";

export const createVideoPlayer: CreatePlayer = async (element, src, events) => {
  const video = document.createElement("video");
  let buffering = false;
  let ready = false;

  video.playsInline = true;
  video.preload = "auto";
  video.className = "h-full w-full";
  video.addEventListener("waiting", () => (buffering = true));
  video.addEventListener("playing", () => (buffering = false));
  video.addEventListener("canplay", () => (buffering = false));
  video.addEventListener("loadedmetadata", () => {
    ready = true;
    events.onReady();
  });
  video.addEventListener("error", events.onBlocked);
  video.src = src;
  element.append(video);

  const state = (): PlayerState => {
    if (!ready) {
      return "unstarted";
    }

    if (video.ended) {
      return "ended";
    }

    if (video.paused) {
      return "paused";
    }

    return buffering || video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA ? "buffering" : "playing";
  };

  return {
    live: false,
    play: () =>
      void video.play().catch((error: Error) => {
        if (error.name === "NotAllowedError") {
          events.onAutoplayBlocked();
        }
      }),
    pause: () => video.pause(),
    seek: (seconds) => {
      video.currentTime = seconds;
    },
    mute: () => (video.muted = true),
    unmute: () => (video.muted = false),
    // iPhones ignore this and use their own volume buttons.
    setVolume: (volume) => (video.volume = volume / 100),
    time: () => video.currentTime,
    duration: () => (Number.isFinite(video.duration) ? video.duration : 0),
    state,
    title: () => "",
    destroy: () => {
      video.pause();
      video.removeEventListener("error", events.onBlocked);
      video.removeAttribute("src");
      video.load();
      video.remove();
    },
  };
};
