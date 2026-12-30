import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

// Boots the real Linux that PortOS ships.
import { V86 } from "v86/build/libv86.mjs";

import { createGuestFs, type GuestFs } from "../src/processes/os/model/linux/guest-fs";
import { createJobs } from "../src/processes/os/model/linux/jobs";
import type { Machine } from "../src/processes/os/model/linux/v86";

const load = (name: string) => ({ buffer: new Uint8Array(readFileSync(`public/linux/${name}`)).buffer });

let machine: Machine;
let disk: GuestFs;
let jobs: ReturnType<typeof createJobs>;

before(async () => {
  machine = new V86({
    wasm_path: "public/linux/v86.wasm",
    memory_size: 128 * 1024 * 1024,
    bios: load("bios.bin"),
    bzimage: load("vmlinuz"),
    initrd: load("initrd.gz"),
    cmdline: "console=ttyS0 quiet tsc=reliable mitigations=off random.trust_cpu=on",
    filesystem: {},
    uart1: true,
    uart2: true,
    virtio_console: true,
    autostart: false,
  });

  await new Promise<void>((done) => machine.add_listener("emulator-loaded", () => done()));
  disk = createGuestFs(machine.fs9p);
  await disk.writeFile("Documents/words.txt", "one two three\n");
  jobs = createJobs(disk, (line) =>
    machine.bus.send("virtio-console0-input-bytes", new TextEncoder().encode(`${line}\n`)),
  );

  let received = "";

  await new Promise<void>((ready) => {
    machine.add_listener("virtio-console0-output-bytes", (bytes) => {
      const lines = (received + new TextDecoder().decode(bytes)).split("\n");

      received = lines.pop()!;

      for (const line of lines) {
        if (line.trim() === "ready") {
          ready();
        } else if (line.startsWith("done ")) {
          jobs.done(line.slice(5).trim());
        }
      }
    });
    machine.run();
  });
}, { timeout: 60_000 });

after(() => machine.destroy());

test("a command returns its output and exit code", async () => {
  assert.deepEqual(await jobs.run("wc -w < words.txt; echo oops >&2; exit 3"), {
    code: 3,
    stdout: "3\n",
    stderr: "oops\n",
  });
});

test("a command reads input, runs in a folder and writes files", async () => {
  const result = await jobs.run("pwd; tr a-z A-Z | tee made.txt", { input: "héllo\n", cwd: "/Documents" });

  assert.equal(result.stdout, "/mnt/portos/Documents\nHéLLO\n");
  assert.equal((await disk.snapshot()).get("Documents/made.txt")?.text, "HéLLO\n");
});

test("job files are never part of the synced files", async () => {
  await jobs.run("true");

  assert.deepEqual([...(await disk.snapshot()).keys()].filter((path) => path.startsWith(".portos")), []);
});

test("commands run side by side", async () => {
  const results = await Promise.all(["sleep 1; echo slow", "echo quick"].map((command) => jobs.run(command)));

  assert.deepEqual(results.map((result) => result.stdout), ["slow\n", "quick\n"]);
});

test("a command that takes too long, floods or is stopped doesn't hang", async () => {
  await assert.rejects(jobs.run("sleep 30", { timeoutMs: 500 }), /too long/);

  const controller = new AbortController();
  const stopped = jobs.run("sleep 30", { signal: controller.signal });

  setTimeout(() => controller.abort(), 200);
  await assert.rejects(stopped, { name: "AbortError" });

  assert.equal((await jobs.run("yes", { timeoutMs: 3000 }).catch(() => null)), null);
  assert.equal((await jobs.run("echo still here")).stdout, "still here\n");
});

test("a missing folder is an error, not a run somewhere else", async () => {
  const result = await jobs.run("echo ran", { cwd: "/Nowhere" });

  assert.equal(result.code, 1);
  assert.equal(result.stdout, "");
});

test("output past the limit doesn't stop the script", async () => {
  const result = await jobs.run("set -e; head -c 2000000 /dev/zero; head -c 2000000 /dev/zero >&2; echo ran > after.txt");

  assert.equal(result.code, 0);
  assert.equal(result.stdout.length, 1048576);
  assert.equal((await disk.snapshot()).get("Documents/after.txt")?.text, "ran\n");
});

test("a command cancelled while being prepared never runs", async () => {
  const controller = new AbortController();
  const cancelled = jobs.run("echo ran > never.txt", { signal: controller.signal });

  controller.abort();
  await assert.rejects(cancelled, { name: "AbortError" });
  await jobs.run("sleep 1");
  assert.equal((await disk.snapshot()).has("Documents/never.txt"), false);
});
