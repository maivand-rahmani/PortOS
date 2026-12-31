import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { createSyncMemory, syncPlayer } from "../src/apps/watch-together/model/player-sync";
import { GRACE_MS, START_LEAD_MS, type HostCommand } from "../src/apps/watch-together/model/protocol";
import { positionAt } from "../src/apps/watch-together/model/sync";
import type { MediaPlayer } from "../src/apps/watch-together/model/players/types";
import { isMedia, mediaLabel, parseMedia, whyNot, type Media } from "../src/apps/watch-together/model/media";
import { parseRoomId } from "../src/apps/watch-together/model/invite";
import { createRoomHub } from "../src/apps/watch-together/server/room-hub";

const VIDEO = "aqz-KE-bpKQ";
const MEDIA: Media = { kind: "youtube", id: VIDEO };

/** A room with a ready host and guest who have both played, on a clock the test moves. */
function watching() {
  let time = 1_000_000;
  const hub = createRoomHub(() => time);
  const host = hub.handle({ type: "create", media: MEDIA, name: "Ann" }).member!;
  const guest = hub.handle({ type: "join", roomId: host.roomId, name: "Ben" }).member!;
  const status = (member: typeof host, video: "ok" | "buffering" | "blocked", ready = true) =>
    hub.handle({ type: "status", ...member, ready, video }).room;

  status(host, "ok");
  status(guest, "ok");
  hub.handle({ type: "control", ...host, command: { type: "play" } });

  return {
    hub,
    host,
    guest,
    status,
    now: () => time,
    control: (command: HostCommand) =>
      hub.handle({ type: "control", ...host, command }).room,
    /** Time passes with everyone still connected, in the state they were last in. */
    pass(ms: number, videos: { host?: "ok" | "buffering"; guest?: "ok" | "buffering" } = {}) {
      time += ms;
      status(host, videos.host ?? "ok");
      const room = status(guest, videos.guest ?? "ok");
      hub.tick();

      return room;
    },
    /** Time passes with only the host still connected. */
    hostAlone(ms: number) {
      time += ms;
      const room = status(host, "ok");
      hub.tick();

      return room;
    },
    room: () => hub.handle({ type: "status", ...host, ready: true, video: "ok" }).room,
  };
}

test("links from every source are understood", () => {
  for (const link of [
    VIDEO,
    `https://www.youtube.com/watch?v=${VIDEO}&t=30`,
    `youtu.be/${VIDEO}?si=x`,
    `https://m.youtube.com/shorts/${VIDEO}`,
    `https://youtube.com/live/${VIDEO}`,
    `https://www.youtube-nocookie.com/embed/${VIDEO}`,
  ]) {
    assert.deepEqual(parseMedia(link), MEDIA, link);
  }

  const others: Array<[string, string, string]> = [
    ["https://vimeo.com/76979871", "vimeo", "76979871"],
    ["https://vimeo.com/76979871/abcdef1234", "vimeo", "76979871/abcdef1234"],
    ["https://player.vimeo.com/video/76979871?h=abcdef1234", "vimeo", "76979871/abcdef1234"],
    ["https://www.twitch.tv/videos/1234567890", "twitch", "v1234567890"],
    ["twitch.tv/SomeChannel", "twitch", "somechannel"],
    ["https://example.com/films/night.mp4?sig=1", "file", "https://example.com/films/night.mp4?sig=1"],
  ];

  for (const [link, kind, id] of others) {
    assert.deepEqual(parseMedia(link), { kind, id }, link);
    assert.ok(isMedia(parseMedia(link)), link);
  }

  for (const link of ["", "hello", "http://example.com/a.mp4", "javascript:alert(1)//a.mp4", `https://evil.example/watch?v=${VIDEO}`]) {
    assert.equal(parseMedia(link), null, link);
  }

  assert.match(whyNot("https://www.netflix.com/watch/1"), /Netflix doesn’t let/);
  assert.equal(isMedia({ kind: "file", id: "http://example.com/a.mp4" }), false);
  assert.equal(isMedia({ kind: "local", id: "100" }), false);
  assert.equal(parseRoomId(" Abc234 "), "abc234");
});

test("buffering shorter than the grace period doesn't pause the room", () => {
  const room = watching();

  room.pass(1000);
  room.pass(500, { guest: "buffering" });
  const after = room.pass(GRACE_MS - 600, { guest: "buffering" });

  assert.equal(after.clock.running, true);
  assert.deepEqual(after.waitingFor, []);
});

test("longer buffering pauses where it began and resumes when they recover", () => {
  const room = watching();

  room.pass(5000);
  const stoppedAt = positionAt(room.room().clock, room.now());

  room.pass(100, { guest: "buffering" });
  const held = room.pass(GRACE_MS, { guest: "buffering" });

  assert.deepEqual(held.waitingFor, [room.guest.viewerId]);
  assert.equal(held.intent, "play");
  assert.equal(held.clock.running, false);
  assert.ok(Math.abs(held.clock.position - stoppedAt - 0.1) < 0.01);

  const resumed = room.pass(3000);

  assert.equal(resumed.clock.running, true);
  assert.equal(resumed.clock.position, held.clock.position);
  assert.ok(resumed.clock.at <= room.now() + START_LEAD_MS);
});

test("the host can continue without someone, who is waited for again once they recover", () => {
  const room = watching();

  room.pass(1000, { guest: "buffering" });
  room.pass(GRACE_MS, { guest: "buffering" });
  const skipped = room.control({ type: "skip" });

  assert.equal(skipped.clock.running, true);
  assert.equal(room.pass(GRACE_MS * 3, { guest: "buffering" }).clock.running, true);

  room.pass(100);
  room.pass(100, { guest: "buffering" });
  assert.equal(room.pass(GRACE_MS, { guest: "buffering" }).clock.running, false);
});

test("a pause by the host stays when buffering ends", () => {
  const room = watching();

  room.pass(1000, { guest: "buffering" });
  room.pass(GRACE_MS, { guest: "buffering" });
  room.control({ type: "pause" });
  const after = room.pass(3000);

  assert.equal(after.intent, "pause");
  assert.equal(after.clock.running, false);
});

test("blocked and not-yet-caught-up viewers aren't waited for", () => {
  const gone = watching();
  gone.pass(1000);
  const late = gone.hub.handle({ type: "join", roomId: gone.host.roomId, name: "Cat" }).member!;
  gone.status(late, "buffering");
  assert.equal(gone.pass(GRACE_MS * 2).clock.running, true, "a late joiner loads without pausing anyone");

  gone.status(gone.guest, "blocked");
  assert.equal(gone.pass(GRACE_MS * 2).viewers.length, 3);
  assert.equal(gone.status(gone.guest, "blocked").clock.running, true);
});

test("a lost connection releases the room, and the return catches up without pausing it", () => {
  const room = watching();
  room.pass(1000, { guest: "buffering" });
  room.pass(GRACE_MS, { guest: "buffering" });

  let snapshot = room.room();

  for (let i = 0; i < 16; i += 1) {
    snapshot = room.hostAlone(1000);
  }

  assert.equal(snapshot.viewers.find((viewer) => viewer.id === room.guest.viewerId)!.online, false);
  assert.equal(snapshot.clock.running, true);

  const back = room.status(room.guest, "buffering");

  assert.equal(back.viewers.find((viewer) => viewer.id === room.guest.viewerId)!.synced, false);
  assert.equal(room.pass(GRACE_MS * 2, { guest: "buffering" }).clock.running, true);
});

test("only the host controls playback, and a token is needed", () => {
  const room = watching();

  assert.throws(() => room.hub.handle({ type: "control", ...room.guest, command: { type: "pause" } }), /Only the host/);
  assert.throws(() => room.hub.handle({ type: "status", ...room.guest, token: "no", ready: true, video: "ok" }), /no longer/);
  assert.equal(JSON.stringify(room.room()).includes(room.host.token), false);
});

test("a player still loading as the room starts doesn't claim to have recovered", () => {
  const player = {
    live: false,
    state: () => "buffering",
    time: () => 4,
    duration: () => 600,
    play() {},
    pause() {},
    seek() {},
    mute() {},
    unmute() {},
  } as unknown as MediaPlayer;
  const room = watching().room();

  assert.equal(
    syncPlayer(createSyncMemory(), { player, room, serverNow: room.clock.at - 100, now: 1, reported: "buffering", muted: false }),
    "buffering",
  );
});

test("chat is kept short, and someone flooding it is ignored for a moment", () => {
  const room = watching();
  const say = (text: string, kind: "text" | "reaction" = "text") =>
    room.hub.handle({ type: "say", ...room.guest, kind, text }).room.messages;

  for (let index = 0; index < 10; index += 1) {
    say(`line ${index}`);
  }

  assert.equal(say("one more").filter((message) => message.kind === "text").length, 6);
  room.pass(6000);
  assert.equal(say("later").at(-1)!.text, "later");
  assert.equal(say("x".repeat(1000)).at(-1)!.text.length, 300);
  assert.throws(() => say("<script>", "reaction"), /Nothing to say/);
});

test("guests control playback only when the host shares it, and never the sharing itself", () => {
  const room = watching();
  const asGuest = (command: HostCommand) => room.hub.handle({ type: "control", ...room.guest, command }).room;

  assert.throws(() => asGuest({ type: "pause" }), /Only the host/);
  room.control({ type: "share", on: true });
  assert.equal(asGuest({ type: "pause" }).intent, "pause");
  assert.throws(() => asGuest({ type: "share", on: false }), /Only the host/);
});

test("the queue plays the next video once, however many players reach the end", () => {
  const room = watching();
  const next: Media = { kind: "vimeo", id: "76979871" };
  // The same video again is next, then another.
  room.hub.handle({ type: "queue", ...room.guest, add: MEDIA });

  room.hub.handle({ type: "queue", ...room.guest, add: next });

  const after = room.pass(0).playback;
  const playing = room.control({ type: "next", after });

  assert.deepEqual(playing.media, MEDIA);
  assert.equal(playing.intent, "play");
  assert.equal(room.control({ type: "next", after }).queue.length, 1);
  assert.equal(room.control({ type: "load", media: MEDIA }).intent, "pause");
});

test("a phone that was locked isn't waited for", () => {
  const room = watching();

  room.hub.handle({ type: "status", ...room.guest, ready: true, video: "buffering", away: true });
  const after = room.pass(0);

  assert.equal(after.clock.running, true);
});

test("Couch reaches the system through one file, so it can leave this repository", () => {
  const app = "src/apps/watch-together";
  const outside = readdirSync(app, { recursive: true, encoding: "utf8" })
    .filter((path) => /\.tsx?$/.test(path) && !["host.ts", "index.ts"].includes(path))
    .filter((path) => /from "@\//.test(readFileSync(`${app}/${path}`, "utf8")));

  assert.deepEqual(outside, []);
});

test("only whoever added a video, or the host, takes it back, whatever names say", () => {
  const room = watching();
  const [queued] = room.hub.handle({ type: "queue", ...room.host, add: MEDIA }).room.queue;

  room.hub.handle({ type: "rename", ...room.guest, name: "Ann" });

  assert.equal(room.hub.handle({ type: "queue", ...room.guest, remove: queued.id }).room.queue.length, 1);
  assert.equal(room.hub.handle({ type: "queue", ...room.host, remove: queued.id }).room.queue.length, 0);
});

test("a Twitch channel starting with v is live, and an odd file name still shows", () => {
  assert.equal(mediaLabel(parseMedia("https://twitch.tv/valkyrae")!), "valkyrae on Twitch");
  assert.equal(mediaLabel(parseMedia("https://example.com/100%.mp4")!), "100%.mp4");
});
