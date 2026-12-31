import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";

import { demoChat } from "../src/apps/rewind/model/demo";
import { makeQuestions } from "../src/apps/rewind/model/game";
import { parseChats } from "../src/apps/rewind/model/parse";
import { parseWhatsApp } from "../src/apps/rewind/model/parse/whatsapp";
import { makeSlides } from "../src/apps/rewind/model/slides";
import { analyze } from "../src/apps/rewind/model/stats/analyze";

// Every chat here is made up. Never add a real export: the repository is public.

const file = (name: string, text: string) => ({ name, bytes: new Uint8Array(new TextEncoder().encode(text)) });
const at = (...parts: [number, number, number, number?, number?, number?]) =>
  Date.UTC(parts[0], parts[1] - 1, parts[2], parts[3] ?? 0, parts[4] ?? 0, parts[5] ?? 0);

test("reads a Russian iPhone WhatsApp export", () => {
  const [chat] = parseWhatsApp(
    [
      "[31.12.2025, 23:59:01] Кухня: \u200eСообщения и звонки защищены сквозным шифрованием.",
      "[31.12.2025, 23:59:05] Аня: с наступающим",
      "всех!",
      "\u200e[01.01.2026, 00:00:10] Марк: \u200eаудиофайл отсутствует",
      "[01.01.2026, 00:01:00] Аня: Данное сообщение удалено",
      "[01.01.2026, 00:02:00] Марк: ура <Сообщение изменено>",
    ].join("\r\n"),
    "Чат WhatsApp с Кухня.zip",
  );

  assert.equal(chat.title, "Кухня");
  assert.deepEqual(
    chat.messages.map(({ author, text, kind }) => [author, text, kind]),
    [
      ["Аня", "с наступающим\nвсех!", "text"],
      ["Марк", "", "voice"],
      ["Марк", "ура", "text"],
    ],
  );
  assert.equal(chat.messages[0].at, at(2025, 12, 31, 23, 59, 5));
});

test("reads American and day-first Android WhatsApp dates", () => {
  const [us] = parseWhatsApp(
    "1/2/25, 11:05\u202fPM - Sam: hi\n1/13/25, 12:00 AM - Alex: <Media omitted>\n1/13/25, 9:00 AM - Sam added Kim",
    "WhatsApp Chat with Alex.txt",
  );

  assert.equal(us.title, "Alex");
  assert.deepEqual(us.messages.map((message) => message.at), [at(2025, 1, 2, 23, 5), at(2025, 1, 13, 0, 0)]);
  assert.equal(us.messages[1].kind, "photo");

  const [eu] = parseWhatsApp("02/01/2025, 09:00 - Sam: hi\n13/01/2025, 10:00 - Sam: yo", "chat.txt");

  assert.equal(eu.messages[0].at, at(2025, 1, 2, 9, 0));
});

test("reads Telegram JSON, one chat or a whole account", async () => {
  const one = {
    name: "Friends",
    type: "private_group",
    messages: [
      { type: "service", action: "create_group", date: "2025-03-01T10:00:00", actor: "Anna" },
      { type: "message", date: "2025-03-01T10:01:00", from: "Anna", text: ["see ", { type: "link", text: "example.org" }] },
      { type: "message", date: "2025-03-01T10:02:00", from: null, media_type: "voice_message", duration_seconds: 42, text: "" },
      { type: "service", action: "phone_call", date: "2025-03-01T10:03:00", actor: "Anna" },
      { type: "message", date: "2025-03-01T10:04:00", from: "Max", photo: "(File not included)", forwarded_from: "News", text: "x" },
    ],
  };
  const [chat] = await parseChats([file("result.json", JSON.stringify(one))]);

  assert.deepEqual(chat.messages.map((message) => message.kind), ["text", "voice", "call", "photo"]);
  assert.equal(chat.messages[0].text, "see example.org");
  assert.equal(chat.messages[1].author, "?");
  assert.equal(chat.messages[1].seconds, 42);
  assert.equal(chat.messages[3].forwarded, true);

  const all = await parseChats([file("result.json", JSON.stringify({ chats: { list: [one, { ...one, name: "Two" }] } }))]);

  assert.equal(all.length, 2);
});

test("reads Telegram HTML pages in order, joined and forwarded messages included", async () => {
  const stamp = (time: string) => `<div class="pull_right date details" title="01.03.2025 ${time} UTC+03:00">x</div>`;
  const header = `<!DOCTYPE html><html><div class="page_header"><div class="content"><div class="text bold">\nFriends\n</div></div></div>`;
  const second = `${header}<div class="message default clearfix joined" id="m3"><div class="body">${stamp("10:02:00")}<div class="text">\nlater<br>line &amp; more\n</div></div></div></html>`;
  const first = `${header}
<div class="message service" id="m-1"><div class="body details">1 March 2025</div></div>
<div class="message default clearfix" id="m1"><div class="body">${stamp("10:00:00")}<div class="from_name">\nAnna \n</div>
<div class="media_wrap clearfix"><div class="media clearfix pull_left media_voice_message"><div class="body"><div class="status details">01:05</div></div></div></div></div></div>
<div class="message default clearfix" id="m2"><div class="body">${stamp("10:01:00")}<div class="from_name">\nMax\n</div>
<div class="forwarded body"><div class="from_name">News <span class="date details"> 01.01.2025</span></div><div class="text">not his words</div></div></div></div></html>`;

  const [chat] = await parseChats([file("messages2.html", second), file("messages.html", first)]);

  assert.equal(chat.title, "Friends");
  assert.deepEqual(
    chat.messages.map(({ author, text, kind }) => [author, text, kind]),
    [
      ["Anna", "", "voice"],
      ["Max", "", "text"],
      ["Max", "later\nline & more", "text"],
    ],
  );
  assert.equal(chat.messages[0].seconds, 65);
});

/** A one-file zip, as an iPhone export is. */
function zip(name: string, text: string) {
  const data = deflateRawSync(Buffer.from(text));
  const label = Buffer.from(name);
  const local = Buffer.alloc(30);
  const entry = Buffer.alloc(46);
  const end = Buffer.alloc(22);

  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt16LE(label.length, 26);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(8, 10);
  entry.writeUInt32LE(data.length, 20);
  entry.writeUInt16LE(label.length, 28);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(local.length + label.length + data.length, 16);

  return new Uint8Array(Buffer.concat([local, label, data, entry, label, end]));
}

test("opens a zipped iPhone export and names the chat after the zip", async () => {
  const [chat] = await parseChats([
    { name: "WhatsApp Chat - Alex.zip", bytes: zip("_chat.txt", "[1/13/25, 9:00:00 AM] Alex: hello") },
  ]);

  assert.equal(chat.title, "Alex");
  assert.equal(chat.messages[0].text, "hello");
});

test("finds nothing in a file that isn't a chat", async () => {
  assert.deepEqual(await parseChats([file("notes.txt", "shopping list\nmilk")]), []);
});

test("counts who starts, who is waited for and the longest silence", () => {
  const message = (author: string, day: number, hour: number, minute: number, text = "hello there") => ({
    author,
    at: at(2025, 1, day, hour, minute),
    text,
    kind: "text" as const,
  });
  const messages = [];

  for (let day = 1; day <= 6; day += 1) {
    messages.push(message("A", day, 10, 0, "пельмени ахаха"), message("B", day, 10, 30), message("A", day, 10, 31));
  }

  messages.push(message("B", 20, 1, 0), message("B", 20, 1, 1), message("B", 20, 1, 2));

  const stats = analyze(messages, 2025)!;
  const [a, b] = [...stats.people].sort((left, right) => left.name.localeCompare(right.name));

  assert.equal(stats.messages, 21);
  assert.equal(a.starts, 6);
  assert.equal(b.starts, 1);
  assert.equal(b.replyMinutes, 30);
  assert.equal(a.replyMinutes, 1);
  assert.equal(a.laughs, 6);
  assert.equal(b.night, 3);
  assert.equal(b.bursts, 1);
  assert.equal(stats.streak.days, 6);
  assert.equal(stats.silence?.breaker, "B");
  assert.equal(a.signature[0].key, "пельмени");
  assert.equal(analyze(messages, 2024), null);
});

test("tells the story of the sample chat in both languages", () => {
  const chat = demoChat(2026);

  for (const lang of ["ru", "en"] as const) {
    for (const period of [2026, "all"] as const) {
      const slides = makeSlides(analyze(chat.messages, period)!, chat.title, period, lang);

      assert.ok(slides.length >= 14, `${slides.length} slides`);
      assert.equal(new Set(slides.map((slide) => slide.id)).size, slides.length);
      assert.ok(!JSON.stringify(slides).includes("undefined"));
    }
  }
});

test("asks who wrote real messages, without giving the name away", () => {
  const chat = demoChat(2026);
  const questions = makeQuestions(chat.messages, 8);

  assert.equal(questions.length, 8);
  for (const question of questions) {
    assert.ok(question.choices.includes(question.answer));
    assert.ok(chat.messages.some((message) => message.author === question.answer && message.text === question.text));
  }
  assert.deepEqual(makeQuestions(chat.messages.filter((message) => message.author === "Sam"), 8), []);
});
