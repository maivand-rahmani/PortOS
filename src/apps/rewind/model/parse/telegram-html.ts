/** Telegram Desktop's HTML export (its default): messages.html, messages2.html, … */
import type { Chat, Message, MessageKind } from "../types";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

const decode = (text: string) =>
  text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] !== "#") return ENTITIES[code] ?? whole;

    const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));

    return point <= 0x10ffff ? String.fromCodePoint(point) : whole;
  });

const plain = (html: string) =>
  decode(
    html
      .replace(/\s*<br\s*\/?>\s*/gi, "\n")
      .replace(/<[^>]*>/g, "")
      .trim(),
  );

/** The inside of the first `<div class="…">` found from `from`, nested divs included. */
function divBody(html: string, open: RegExp) {
  const start = open.exec(html);

  if (!start) return null;

  const tags = /<div\b|<\/div>/g;
  const from = start.index + start[0].length;
  let depth = 1;

  tags.lastIndex = from;

  for (let tag = tags.exec(html); tag; tag = tags.exec(html)) {
    depth += tag[0] === "</div>" ? -1 : 1;

    if (depth === 0) {
      return { outer: html.slice(start.index, tags.lastIndex), inner: html.slice(from, tag.index) };
    }
  }

  return { outer: html.slice(start.index), inner: html.slice(from) };
}

const MEDIA: Array<[RegExp, MessageKind]> = [
  [/media_voice_message/, "voice"],
  [/video_file_wrap|media_video/, "video"],
  [/sticker_wrap/, "sticker"],
  [/animated_wrap/, "gif"],
  [/photo_wrap|media_photo/, "photo"],
  [/media_call/, "call"],
  [/media_audio_file/, "audio"],
  [/media_file/, "file"],
];

function mediaKind(html: string): MessageKind {
  if (!/media_wrap/.test(html)) return "text";
  // A video note is a round video: its own folder, or its own title when the file was left out.
  if (/round_video_messages|>\s*Video message\s*</.test(html)) return "video-note";

  return MEDIA.find(([pattern]) => pattern.test(html))?.[1] ?? "text";
}

const duration = (html: string) => {
  const match = html.match(/class="status details">\s*(?:(\d+):)?(\d+):(\d\d)/);

  return match ? Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]) : 0;
};

export function parseTelegramHtml(pages: string[]): Chat[] {
  const messages: Message[] = [];
  let title = "";
  let author = "";

  for (const page of pages) {
    title ||= plain(page.match(/class="page_header">[\s\S]*?class="text bold">([\s\S]*?)<\/div>/)?.[1] ?? "");

    for (const block of page.split(/(?=<div class="message (?:default|service))/)) {
      if (!block.startsWith('<div class="message default')) continue;

      const forwarded = divBody(block, /<div class="forwarded body">/);
      // The forwarded message has its own sender and text, which are not this person's.
      const own = forwarded ? block.replace(forwarded.outer, "") : block;
      const name = divBody(own, /<div class="from_name">/);

      if (name) {
        // "Name via @bot" keeps only the name.
        author = plain(name.inner.split("<span")[0]) || "?";
      }

      const date = own.match(/class="pull_right date details" title="(\d\d)\.(\d\d)\.(\d{4}) (\d\d):(\d\d):(\d\d)/);

      if (!date || !author) continue;

      const media = divBody(forwarded?.inner ?? block, /<div class="media_wrap[^"]*">/);
      const kind = media ? mediaKind(media.outer) : "text";
      const seconds = media && (kind === "voice" || kind === "video-note") ? duration(media.outer) : 0;
      const text = divBody(own, /<div class="text">/);

      messages.push({
        author,
        at: Date.UTC(+date[3], +date[2] - 1, +date[1], +date[4], +date[5], +date[6]),
        text: text ? plain(text.inner) : "",
        kind,
        ...(seconds ? { seconds } : {}),
        ...(forwarded ? { forwarded: true } : {}),
      });
    }
  }

  return messages.length ? [{ title, source: "telegram", messages }] : [];
}
