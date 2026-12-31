/** Turns whatever the person picked into chats. Everything happens in this browser tab. */
import type { Chat } from "../types";
import { parseTelegramHtml } from "./telegram-html";
import { parseTelegramJson } from "./telegram-json";
import { parseWhatsApp } from "./whatsapp";
import { isZip, readZip } from "./zip";

export type SourceFile = { name: string; bytes: Uint8Array<ArrayBuffer> };

const CHAT_FILE = /(^|\/)(result\.json|messages\d*\.html|[^/]+\.txt)$/i;

async function unpack(file: SourceFile): Promise<SourceFile[]> {
  if (!isZip(file.bytes)) return [file];

  const inside = readZip(file.bytes).filter((entry) => CHAT_FILE.test(entry.name));

  return Promise.all(
    inside.map(async (entry) => ({
      // iPhone names the text `_chat.txt`: the zip's own name says who it is with.
      name: entry.name.endsWith("_chat.txt") ? file.name : entry.name,
      bytes: await entry.read(),
    })),
  );
}

const page = (name: string) => Number(name.match(/messages(\d*)\.html$/i)?.[1] || 1);

export async function parseChats(files: SourceFile[]): Promise<Chat[]> {
  const unpacked = (await Promise.all(files.map(unpack))).flat();
  const chats: Chat[] = [];
  const html: Array<{ name: string; text: string }> = [];

  for (const { name, bytes } of unpacked) {
    const text = new TextDecoder().decode(bytes);
    const start = text.slice(0, 200).trimStart();

    if (start.startsWith("{")) {
      chats.push(...parseTelegramJson(text));
    } else if (start.startsWith("<!DOCTYPE") || start.startsWith("<html")) {
      html.push({ name, text });
    } else {
      chats.push(...parseWhatsApp(text, name));
    }
  }

  html.sort((left, right) => page(left.name) - page(right.name));
  chats.push(...parseTelegramHtml(html.map((entry) => entry.text)));

  return chats
    .filter((chat) => chat.messages.length > 0)
    .map((chat) => ({ ...chat, messages: [...chat.messages].sort((left, right) => left.at - right.at) }))
    .sort((left, right) => right.messages.length - left.messages.length);
}
