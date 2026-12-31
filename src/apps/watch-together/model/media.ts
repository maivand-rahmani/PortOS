/** What a room can watch: the sources with a player Couch is allowed to drive. */

export type MediaKind = "youtube" | "vimeo" | "twitch" | "file" | "local";

export type Media = {
  kind: MediaKind;
  /** YouTube or Vimeo id, a Twitch video ("v123") or channel, a file's address, or a local file's size. */
  id: string;
  /** The name of a local file, so friends know which one to pick. */
  title?: string;
};

export const SOURCE_NAMES: Record<MediaKind, string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  twitch: "Twitch",
  file: "Video link",
  local: "Own file",
};

const YOUTUBE_ID = /^[\w-]{11}$/;
/** Vimeo's number, with the extra code of an unlisted video. */
const VIMEO_ID = /^\d{6,12}(\/[a-f0-9]{8,16})?$/;
const TWITCH_ID = /^(v\d{6,12}|[a-z0-9_]{3,25})$/;
const VIDEO_FILE = /\.(mp4|m4v|webm|ogv|mov|m3u8|mp3|m4a)$/i;
const MAX_LINK = 1000;

/** Services that protect their videos and offer no player to other sites. */
const CLOSED: Record<string, string> = {
  "netflix.com": "Netflix",
  "disneyplus.com": "Disney+",
  "primevideo.com": "Prime Video",
  "hulu.com": "Hulu",
  "max.com": "Max",
  "tv.apple.com": "Apple TV+",
  "kinopoisk.ru": "Кинопоиск",
  "hd.kinopoisk.ru": "Кинопоиск",
  "okko.tv": "Okko",
  "ivi.ru": "Иви",
};

function toUrl(text: string): URL | null {
  try {
    return new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
}

const hostOf = (url: URL) => url.hostname.replace(/^(www|m|music)\./, "");

/** Twitch ids are past broadcasts ("v" and a number) or channel names, which may also start with "v". */
export const isBroadcast = (id: string) => /^v\d{6,12}$/.test(id);

/** The media behind a pasted link or a bare YouTube id, or null. */
export function parseMedia(input: string): Media | null {
  const text = input.trim();

  if (YOUTUBE_ID.test(text)) {
    return { kind: "youtube", id: text };
  }

  const url = text.includes(".") && !/\s/.test(text) ? toUrl(text) : null;

  if (!url) {
    return null;
  }

  const host = hostOf(url);
  const parts = url.pathname.split("/").filter(Boolean);
  const [first, second] = parts;
  const found = (kind: MediaKind, id: string | null | undefined, pattern: RegExp) =>
    id && pattern.test(id) ? { kind, id } : null;

  if (host === "youtu.be") {
    return found("youtube", first, YOUTUBE_ID);
  }

  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const id = first === "watch" ? url.searchParams.get("v") : ["embed", "shorts", "live", "v"].includes(first) ? second : null;

    return found("youtube", id, YOUTUBE_ID);
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const [id, unlisted = url.searchParams.get("h")] = first === "video" ? parts.slice(1) : parts;

    return found("vimeo", unlisted ? `${id}/${unlisted}` : id, VIMEO_ID);
  }

  if (host === "twitch.tv") {
    return first === "videos"
      ? found("twitch", second && `v${second}`, TWITCH_ID)
      : parts.length === 1
        ? found("twitch", first.toLowerCase(), TWITCH_ID)
        : null;
  }

  // Only https: a secure page can't play anything else.
  return url.protocol === "https:" && VIDEO_FILE.test(url.pathname) && url.href.length <= MAX_LINK
    ? { kind: "file", id: url.href }
    : null;
}

/** Why a link can't be watched together, for the person who pasted it. */
export function whyNot(input: string): string {
  const url = toUrl(input.trim());
  const service = url ? CLOSED[hostOf(url)] : undefined;

  return service
    ? `${service} doesn’t let other sites play its videos, so Couch can’t sync it.`
    : "Paste a YouTube, Vimeo or Twitch link, or a direct https link to a video file.";
}

/** Whether something sent over the network is media a room can hold. */
export function isMedia(value: unknown): value is Media {
  if (!value || typeof value !== "object") {
    return false;
  }

  const { kind, id, title } = value as Record<string, unknown>;

  if (typeof id !== "string" || (title !== undefined && (typeof title !== "string" || title.length > 120))) {
    return false;
  }

  switch (kind) {
    case "youtube":
      return YOUTUBE_ID.test(id);
    case "vimeo":
      return VIMEO_ID.test(id);
    case "twitch":
      return TWITCH_ID.test(id);
    case "file":
      return parseMedia(id)?.kind === "file" && id.length <= MAX_LINK;
    case "local":
      return /^\d{1,13}$/.test(id) && Boolean(title);
    default:
      return false;
  }
}

/** Only what a room keeps, whatever else was sent along. */
export const cleanMedia = ({ kind, id, title }: Media): Media => (title ? { kind, id, title } : { kind, id });

export const mediaKey = (media: Media) => `${media.kind}:${media.id}`;

export function mediaLabel(media: Media) {
  if (media.title) {
    return media.title;
  }

  if (media.kind === "file") {
    const name = new URL(media.id).pathname.split("/").pop() || media.id;

    try {
      return decodeURIComponent(name);
    } catch {
      // A lone "%", as in "100%.mp4", is allowed in a link.
      return name;
    }
  }

  if (media.kind === "twitch" && !isBroadcast(media.id)) {
    return `${media.id} on Twitch`;
  }

  return `${SOURCE_NAMES[media.kind]} video`;
}

export const thumbnail = (media: Media) =>
  media.kind === "youtube" ? `https://i.ytimg.com/vi/${media.id}/mqdefault.jpg` : null;
