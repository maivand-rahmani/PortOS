/** Telegram Desktop's "Machine-readable JSON" export: one chat, or every chat at once. */
import type { Chat, Message, MessageKind } from "../types";

type Raw = Record<string, unknown>;

const isObject = (value: unknown): value is Raw => typeof value === "object" && value !== null;

const KINDS: Record<string, MessageKind> = {
  voice_message: "voice",
  video_message: "video-note",
  video_file: "video",
  animation: "gif",
  sticker: "sticker",
  audio_file: "audio",
};

const plainText = (text: unknown): string =>
  typeof text === "string"
    ? text
    : Array.isArray(text)
      ? text.map((part) => (typeof part === "string" ? part : isObject(part) ? String(part.text ?? "") : "")).join("")
      : "";

export function wallClock(date: string) {
  const match = date.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)/);

  return match
    ? Date.UTC(+match[1], +match[2] - 1, +match[3], +match[4], +match[5], +match[6])
    : Number.NaN;
}

function toMessage(raw: unknown): Message | null {
  if (!isObject(raw)) return null;

  const at = wallClock(String(raw.date ?? ""));
  const call = raw.type === "service" && raw.action === "phone_call";

  if (Number.isNaN(at) || (raw.type !== "message" && !call)) return null;

  const author = String((call ? raw.actor : raw.from) ?? "").trim();
  const kind: MessageKind = call
    ? "call"
    : (KINDS[String(raw.media_type)] ?? (raw.photo ? "photo" : raw.file ? "file" : "text"));
  const seconds = Number(raw.duration_seconds);

  return {
    // A deleted account has no name.
    author: author || "?",
    at,
    text: call ? "" : plainText(raw.text),
    kind,
    ...(seconds > 0 && (kind === "voice" || kind === "video-note") ? { seconds } : {}),
    ...(raw.forwarded_from !== undefined ? { forwarded: true } : {}),
  };
}

function toChat(raw: Raw): Chat {
  const messages = (raw.messages as unknown[]).flatMap((entry) => toMessage(entry) ?? []);

  return { title: String(raw.name ?? ""), source: "telegram", messages };
}

export function parseTelegramJson(json: string): Chat[] {
  const data: unknown = JSON.parse(json);

  if (!isObject(data)) return [];
  if (Array.isArray(data.messages)) return [toChat(data)];

  const list = isObject(data.chats) && Array.isArray(data.chats.list) ? data.chats.list : [];

  return list.filter((chat): chat is Raw => isObject(chat) && Array.isArray(chat.messages)).map(toChat);
}
