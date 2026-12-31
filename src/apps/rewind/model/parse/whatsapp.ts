/** WhatsApp's "Export chat" text file, as iPhone and Android write it. */
import type { Chat, Message, MessageKind } from "../types";

/** `[31.12.2025, 23:59:01] Name: text` on iPhone, `31/12/2025, 23:59 - Name: text` on Android. */
const LINE =
  /^\[?(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(?:(?:в|at)\s+)?(\d{1,2})[:.](\d\d)(?:[:.](\d\d))?(?:\s*([ap])\.?\s?m\.?)?(?:\]\s?|\s+[-–]\s)(.*)$/i;

const MARKS = /[\u200e\u200f\u202a-\u202e\ufeff]/g;

const MEDIA: Array<[RegExp, MessageKind]> = [
  [/^(sticker omitted|стикер (отсутствует|пропущен))|STK-\d+.*\.webp/i, "sticker"],
  [/^(audio omitted|аудио(файл)? (отсутствует|пропущен[оа]?))|(PTT|AUDIO)-\d+.*\.(opus|m4a|ogg)/i, "voice"],
  [/^(video note omitted|видеосообщение (отсутствует|пропущено))/i, "video-note"],
  [/^(GIF omitted|GIF (отсутствует|пропущен[оа]?))|GIF-\d+/i, "gif"],
  [/^(video omitted|видео (отсутствует|пропущено))|VID(EO)?-\d+.*\.(mp4|mov)/i, "video"],
  [/^(image omitted|изображение (отсутствует|пропущено)|фото (отсутствует|пропущено))|(IMG|PHOTO)-\d+.*\.(jpe?g|png)/i, "photo"],
  [/^(document omitted|документ (отсутствует|пропущен))|DOC-\d+/i, "file"],
  [/^(<media omitted>|<без медиафайлов>|<медиафайл(ы)? (отсутству|пропущен)[^>]*>)/i, "photo"],
  [/^<(attached|прикреплено):/i, "file"],
  [/^(missed )?(voice|video) call(?!\w)|^(пропущенный )?(аудио|видео)звонок/i, "call"],
];

const DELETED =
  /^(this message was deleted|you deleted this message|(данное|это) сообщение (было )?удалено|вы удалили (данное|это) сообщение)\.?$/i;
const NOTICE = /end-to-end encrypted|сквозным шифрованием/i;
const EDITED = /\s*<(this message was edited|сообщение изменено)>\s*$/i;

type Row = { a: number; b: number; c: number; hour: number; minute: number; second: number; half?: string; rest: string };

/** Which way round the date is written. Decided once, from the whole file. */
function dateOrder(rows: Row[]) {
  if (rows.some((row) => row.a > 31)) return "ymd";
  if (rows.some((row) => row.a > 12)) return "dmy";
  if (rows.some((row) => row.b > 12)) return "mdy";

  // Nothing above 12: the American order is the one that goes with AM and PM.
  return rows.some((row) => row.half) ? "mdy" : "dmy";
}

function timestamp(row: Row, order: string) {
  const [year, month, day] =
    order === "ymd" ? [row.a, row.b, row.c] : order === "mdy" ? [row.c, row.a, row.b] : [row.c, row.b, row.a];
  const hour = row.half ? (row.hour % 12) + (row.half.toLowerCase() === "p" ? 12 : 0) : row.hour;

  return Date.UTC(year < 100 ? 2000 + year : year, month - 1, day, hour, row.minute, row.second);
}

function toMessage(row: Row, order: string): Message | null {
  const split = row.rest.indexOf(": ");

  // Lines with no sender are WhatsApp's own notices ("Alex added Sam").
  if (split < 1) return null;

  const author = row.rest.slice(0, split).replace(MARKS, "").trim();
  let text = row.rest
    .slice(split + 2)
    .replace(MARKS, "")
    .replace(EDITED, "");

  if (NOTICE.test(text) || DELETED.test(text.trim())) return null;

  const [first, ...more] = text.split("\n");
  const media = MEDIA.find(([pattern]) => pattern.test(first.trim()));

  if (media) {
    text = more.join("\n");
  }

  return { author, at: timestamp(row, order), text: text.trim(), kind: media?.[1] ?? "text" };
}

export function parseWhatsApp(content: string, fileName: string): Chat[] {
  const rows: Row[] = [];

  for (const raw of content.split(/\r?\n/)) {
    const line = raw.replace(/^[\u200e\u200f\ufeff]+/, "");
    const match = line.match(LINE);

    if (match) {
      const [, a, b, c, hour, minute, second, half, rest] = match;

      rows.push({ a: +a, b: +b, c: +c, hour: +hour, minute: +minute, second: +(second ?? 0), half, rest });
    } else if (rows.length) {
      rows[rows.length - 1].rest += `\n${raw}`;
    }
  }

  const order = dateOrder(rows);
  const messages = rows.flatMap((row) => toMessage(row, order) ?? []);
  const title =
    fileName.match(/(?:WhatsApp Chat (?:with|-)|Чат WhatsApp с(?: контактом)?)\s*(.+?)(?:\.txt|\.zip)?$/i)?.[1] ?? "";

  return messages.length ? [{ title, source: "whatsapp", messages }] : [];
}
