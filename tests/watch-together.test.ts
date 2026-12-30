import assert from "node:assert/strict";
import { test } from "node:test";

import { createSyncMemory, syncPlayer } from "../src/apps/watch-together/model/player-sync";
import { GRACE_MS, START_LEAD_MS, type HostCommand } from "../src/apps/watch-together/model/protocol";
import { positionAt } from "../src/apps/watch-together/model/sync";
import { PLAYER_STATE, type YouTubePlayer } from "../src/apps/watch-together/model/youtube-player";
import { parseVideoId } from "../src/apps/watch-together/model/youtube-link";
import { createRoomHub } from "../src/apps/watch-together/server/room-hub";

const VIDEO = "aqz-KE-bpKQ";

/** A room with a ready host and guest who have both played, on a clock the test moves. */
function watching() {
  let time = 1_000_000;
  const hub = createRoomHub(() => time);
  const host = hub.handle({ type: "create", videoId: VIDEO, name: "Ann" }).member!;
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

test("YouTube links of every shape give the video id", () => {
  for (const link of [
    VIDEO,
    `https://www.youtube.com/watch?v=${VIDEO}&t=30`,
    `youtu.be/${VIDEO}?si=x`,
    `https://m.youtube.com/shorts/${VIDEO}`,
    `https://youtube.com/live/${VIDEO}`,
    `https://www.youtube-nocookie.com/embed/${VIDEO}`,
  ]) {
    assert.equal(parseVideoId(link), VIDEO, link);
  }

  for (const link of ["", "hello", "https://vimeo.com/1234", `https://evil.example/watch?v=${VIDEO}`]) {
    assert.equal(parseVideoId(link), null, link);
  }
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
    getPlayerState: () => PLAYER_STATE.buffering,
    getCurrentTime: () => 4,
    getDuration: () => 600,
    playVideo() {},
    pauseVideo() {},
    seekTo() {},
    mute() {},
    unMute() {},
  } as unknown as YouTubePlayer;
  const room = watching().room();

  assert.equal(
    syncPlayer(createSyncMemory(), { player, room, serverNow: room.clock.at - 100, now: 1, reported: "buffering", muted: false }),
    "buffering",
  );
});
