const VIDEO_ID = /^[\w-]{11}$/;

export const isVideoId = (value: unknown): value is string => typeof value === "string" && VIDEO_ID.test(value);

/** The video id in a YouTube link or a bare id, or null. */
export function parseVideoId(input: string): string | null {
  const text = input.trim();

  if (isVideoId(text)) {
    return text;
  }

  let url: URL;

  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const [first, second] = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined = null;

  if (host === "youtu.be") {
    id = first;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = first === "watch" ? url.searchParams.get("v") : ["embed", "shorts", "live", "v"].includes(first) ? second : null;
  }

  return isVideoId(id) ? id : null;
}
