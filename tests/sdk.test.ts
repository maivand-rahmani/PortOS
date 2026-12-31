import assert from "node:assert/strict";
import { test } from "node:test";

import { connectHost, defineApp, isDefinedApp, readJsonAtPath, type PortosFiles } from "../packages/sdk/src/index";
import { createTestHost } from "../packages/sdk/src/testing";
import { addBackHandler, goBackInWindow } from "../src/processes/os/model/back";

const config = {
  id: "sample",
  name: "Sample",
  description: "",
  icon: () => null,
  tint: "#000",
  window: { width: 1, height: 1 },
  load: async () => ({ component: () => null }),
};

test("only apps made with defineApp count, and a bad id is refused", () => {
  assert.equal(isDefinedApp(defineApp(config)), true);
  assert.equal(isDefinedApp(config), false);
  assert.throws(() => defineApp({ ...config, id: "Not Valid" }), /lower-case/);
});

test("saved data reads as null when missing or broken", async () => {
  let text = "{";
  const files = {
    resolve: async (path: string) => (path === "/a.json" ? { type: "file", id: "a" } : null),
    readText: async () => ({ content: text }),
  } as unknown as PortosFiles;

  connectHost(createTestHost({ files }));

  assert.equal(await readJsonAtPath("/missing.json"), null);
  assert.equal(await readJsonAtPath("/a.json"), null);
  text = '{"n":1}';
  assert.deepEqual(await readJsonAtPath("/a.json"), { n: 1 });
});

test("back goes to the newest screen of a window, then has nothing left", () => {
  const calls: string[] = [];
  const first = addBackHandler("w", () => calls.push("first"));
  const second = addBackHandler("w", () => calls.push("second"));

  assert.equal(goBackInWindow("w"), true);
  second();
  assert.equal(goBackInWindow("w"), true);
  first();
  assert.equal(goBackInWindow("w"), false);
  assert.deepEqual(calls, ["second", "first"]);
});
