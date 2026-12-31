import assert from "node:assert/strict";
import { test } from "node:test";

import { formatCode, parseCode, type Member, type PollReply } from "../src/apps/beam/model/protocol";
import { createTransfer, safeName, type TransferItem, type Wire } from "../src/apps/beam/model/transfer";
import { createHub, MAX_MISSES, ROOM_TTL_MS } from "../src/apps/beam/server/hub";

test("a code is read from what people type or paste", () => {
  assert.equal(parseCode(" Abc 23d "), "abc23d");
  assert.equal(parseCode(formatCode("abc23d")), "abc23d");
  assert.equal(parseCode("https://os.example.com/?open=beam&code=abc23d"), "abc23d");
  assert.equal(parseCode("abc10d"), null);
  assert.equal(parseCode("hello"), null);
});

test("a room takes two devices and passes details only between them", () => {
  const hub = createHub();
  const host = hub.handle({ type: "open" }) as Member;
  const guest = hub.handle({ type: "join", code: host.code }) as Member;

  assert.throws(() => hub.handle({ type: "join", code: host.code }), /already in use/);
  assert.throws(() => hub.handle({ type: "poll", code: host.code, token: "guess" }), /expired/);
  hub.handle({ ...host, type: "send", signal: { kind: "offer", sdp: "x" } });
  assert.deepEqual(hub.handle({ ...guest, type: "poll" }), { peer: true, signals: [{ kind: "offer", sdp: "x" }] });
  assert.deepEqual((hub.handle({ ...guest, type: "poll" }) as PollReply).signals, []);
});

test("rooms expire and guessing is slowed down", () => {
  let now = 1_000_000;
  const hub = createHub(() => now);
  const host = hub.handle({ type: "open" }) as Member;

  now += ROOM_TTL_MS + 1;
  assert.throws(() => hub.handle({ type: "join", code: host.code }), /No device/);

  for (let i = 1; i < MAX_MISSES; i += 1) {
    assert.throws(() => hub.handle({ type: "join", code: "zzzzzz" }), /No device/);
  }

  assert.throws(() => hub.handle({ type: "join", code: "zzzzzz" }), /Too many/);
});

test("a received name can't leave its folder", () => {
  assert.equal(safeName("../../etc/passwd"), "..-..-etc-passwd");
  assert.equal(safeName(".."), "file");
  assert.equal(safeName(42), "file");
});

/** Two ends joined in memory, each with what it shows and what it saved. */
function pair(save: (name: string, blob: Blob) => Promise<string> = async () => "node") {
  const side = () => {
    const items = new Map<string, TransferItem>();
    const saved: { name: string; blob: Blob }[] = [];
    let other: (data: string | ArrayBuffer) => void = () => {};
    const wire: Wire = { maxMessageSize: 4, drain: () => new Promise((resolve) => setImmediate(resolve)), send: (data) => queueMicrotask(() => other(data)) };
    const transfer = createTransfer(wire, {
      onItem: (item) => void items.set(item.id, item),
      onChange: (id, change) => void items.set(id, { ...items.get(id)!, ...change } as TransferItem),
      save: async (name, blob) => {
        saved.push({ name, blob });

        return save(name, blob);
      },
    });

    return { items, saved, transfer, connect: (next: typeof other) => (other = next) };
  };
  const a = side();
  const b = side();

  a.connect(b.transfer.receive);
  b.connect(a.transfer.receive);

  return { a, b };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
const statuses = (items: Map<string, TransferItem>) => [...items.values()].map((item) => item.status);

test("files arrive whole, in order, and are confirmed", async () => {
  const { a, b } = pair();

  a.transfer.sendFile(new Blob(["hello, other device"]), "one.txt");
  a.transfer.sendFile(new Blob([]), "empty.bin");
  a.transfer.sendText("привет");
  await settle();

  assert.deepEqual(await Promise.all(b.saved.map(async (file) => [file.name, await file.blob.text()])), [
    ["one.txt", "hello, other device"],
    ["empty.bin", ""],
  ]);
  assert.deepEqual(statuses(a.items).sort(), ["done", "done", "done"]);
  assert.deepEqual(statuses(b.items), ["done", "done", "done"]);
});

test("either side can stop a file, and the next one still goes", async () => {
  for (const stopper of ["sender", "receiver"] as const) {
    const { a, b } = pair();

    a.transfer.sendFile(new Blob(["x".repeat(4000)]), "big.bin");
    a.transfer.sendFile(new Blob(["next"]), "next.txt");

    // Wait until the first pieces of the big file have crossed.
    while (![...b.items.values()].some((item) => item.kind === "file" && item.moved > 0)) {
      await new Promise((resolve) => setImmediate(resolve));
    }


    if (stopper === "sender") {
      a.transfer.cancel([...a.items.keys()][0]);
    } else {
      b.transfer.cancel([...b.items.keys()][0]);
    }

    await settle();
    assert.deepEqual(b.saved.map((file) => file.name), ["next.txt"], stopper);
  }
});

test("a file that can't be saved is reported to both sides", async () => {
  const { a, b } = pair(async () => {
    throw new Error("Disk full.");
  });

  a.transfer.sendFile(new Blob(["data"]), "a.txt");
  await settle();
  assert.deepEqual(statuses(a.items), ["failed"]);
  assert.deepEqual(statuses(b.items), ["failed"]);
});
