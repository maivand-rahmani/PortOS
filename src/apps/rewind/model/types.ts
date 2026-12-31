export type MessageKind =
  | "text"
  | "photo"
  | "video"
  | "voice"
  | "video-note"
  | "sticker"
  | "gif"
  | "audio"
  | "file"
  | "call";

export type Message = {
  author: string;
  /** Wall-clock time as the chat showed it, stored as if it were UTC: read it with getUTC*. */
  at: number;
  /** What the person typed, including a caption. Empty for bare media. */
  text: string;
  kind: MessageKind;
  /** Length of a voice or video note, where the export says. */
  seconds?: number;
  forwarded?: boolean;
};

export type Chat = {
  /** The chat's name, when the export carries one. */
  title: string;
  source: "telegram" | "whatsapp" | "demo";
  messages: Message[];
};

export type Lang = "ru" | "en";

/** "all" or a year. */
export type Period = "all" | number;
