import assert from "node:assert/strict";
import { after, test } from "node:test";

// The real shared folder of the emulator, without booting Linux.
import { V86 } from "v86/build/libv86.mjs";

import { createGuestFs } from "../src/processes/os/model/linux/guest-fs";
import { createFileSync } from "../src/processes/os/model/linux/sync";
import type { GuestDisk } from "../src/processes/os/model/linux/v86";
import { DIR_IDS, files } from "../src/processes/os/model/files";

const machines: { destroy: () => Promise<void> }[] = [];

after(() => Promise.all(machines.map((machine) => machine.destroy())));

async function setup() {
  await files.init();

  const machine = new V86({ wasm_path: "public/linux/v86.wasm", filesystem: {}, autostart: false });

  await new Promise<void>((done) => machine.add_listener("emulator-loaded", () => done()));
  machines.push(machine);

  const disk = (machine as unknown as { fs9p: GuestDisk }).fs9p;
  const guest = createGuestFs(disk);
  const sync = createFileSync(files, guest);
  const read = async (path: string) => (await guest.snapshot()).get(path)?.text;
  const hostRead = async (path: string) => {
    const node = await files.resolve(path);

    return node ? (await files.readText(node.id)).content : undefined;
  };
  const folder = async (name: string) => (await files.createDirectory(DIR_IDS.documents, name)).id;

  return { guest, sync, read, hostRead, folder };
}

test("files travel both ways and keep their ids", async () => {
  const { guest, sync, read, hostRead, folder } = await setup();
  const id = await folder("both");
  const node = await files.createFile(id, "a.txt", "from PortOS");

  assert.deepEqual(await sync.run(), []);
  assert.equal(await read("Documents/both/a.txt"), "from PortOS");

  await guest.writeFile("Documents/both/a.txt", "from Linux");
  await guest.writeFile("Documents/both/sub/b.txt", "new in Linux");
  assert.deepEqual(await sync.run(), []);
  assert.equal(await hostRead("/Documents/both/a.txt"), "from Linux");
  assert.equal(await hostRead("/Documents/both/sub/b.txt"), "new in Linux");

  await files.write(node.id, "");
  assert.deepEqual(await sync.run(), []);
  assert.equal(await read("Documents/both/a.txt"), "");

  await guest.move("Documents/both/a.txt", "Documents/both/moved/c.txt");
  assert.deepEqual(await sync.run(), []);
  assert.equal((await files.resolve("/Documents/both/moved/c.txt"))?.id, node.id);

  await files.rename(node.id, "d.txt");
  assert.deepEqual(await sync.run(), []);
  assert.equal(await read("Documents/both/moved/d.txt"), "");
  assert.equal(await read("Documents/both/moved/c.txt"), undefined);
});

test("a delete in Linux goes to the Trash, a folder as one piece", async () => {
  const { guest, sync, folder } = await setup();
  const id = await folder("gone");
  const node = await files.createFile(id, "a.txt", "keep me");

  await sync.run();
  await guest.remove("Documents/gone/a.txt");
  await guest.remove("Documents/gone");
  assert.deepEqual(await sync.run(), []);

  assert.equal(await files.isTrashed(id), true);
  assert.equal((await files.stat(node.id))?.parentId, id);
});

test("a delete in PortOS removes the file in Linux unless Linux changed it", async () => {
  const { guest, sync, read, hostRead, folder } = await setup();
  const id = await folder("deleted");
  const plain = await files.createFile(id, "plain.txt", "one");
  const edited = await files.createFile(id, "edited.txt", "one");

  await sync.run();
  await guest.writeFile("Documents/deleted/edited.txt", "two");
  await files.trash(plain.id);
  await files.trash(edited.id);
  assert.deepEqual(await sync.run(), []);

  assert.equal(await read("Documents/deleted/plain.txt"), undefined);
  assert.equal(await hostRead("/Documents/deleted/edited.txt"), "two");
});

test("when both sides change a file, both texts are kept", async () => {
  const { guest, sync, read, hostRead, folder } = await setup();
  const id = await folder("conflict");
  const node = await files.createFile(id, "a.txt", "start");

  await sync.run();
  await files.write(node.id, "PortOS edit");
  await guest.writeFile("Documents/conflict/a.txt", "Linux edit");
  assert.deepEqual(await sync.run(), []);

  assert.equal(await hostRead("/Documents/conflict/a.txt"), "PortOS edit");
  assert.equal(await hostRead("/Documents/conflict/a (Linux copy).txt"), "Linux edit");
  assert.equal(await read("Documents/conflict/a.txt"), "PortOS edit");
});

test("what PortOS can't hold stays in Linux and is reported", async () => {
  const { guest, sync, read, folder } = await setup();

  await folder("limits");
  await sync.run();
  await guest.writeFile("loose.txt", "at the top level");

  const issues = await sync.run();

  assert.equal(issues.length, 1);
  assert.match(issues[0], /loose\.txt/);
  assert.equal(await read("loose.txt"), "at the top level");
});

test("a protected folder deleted in Linux comes back", async () => {
  const { guest, sync } = await setup();

  await sync.run();
  await guest.remove("Templates");
  await sync.run();
  await sync.run();

  assert.ok((await guest.snapshot()).has("Templates"));
});

test("dot files stay in Linux and travel both ways", async () => {
  const { guest, sync, read, hostRead, folder } = await setup();
  const id = await folder("dots");

  await files.createFile(id, ".from-portos", "p");
  await sync.run();
  await guest.writeFile("Documents/dots/.env", "A=1");
  await guest.writeFile("Documents/dots/.config/app", "x");
  await sync.run();
  assert.deepEqual(await sync.run(), []);

  assert.equal(await read("Documents/dots/.env"), "A=1");
  assert.equal(await read("Documents/dots/.from-portos"), "p");
  assert.equal(await hostRead("/Documents/dots/.config/app"), "x");
});

test("a PortOS file too big to copy back still follows PortOS, without warnings", async () => {
  const { sync, read, folder } = await setup();
  const id = await folder("big");
  const big = await files.createFile(id, "big.txt", "x".repeat(3 * 1024 * 1024));
  const nul = await files.createFile(id, "nul.txt", "a\0b");

  await sync.run();
  assert.deepEqual(await sync.run(), []);

  await files.write(big.id, "y".repeat(3 * 1024 * 1024));
  assert.deepEqual(await sync.run(), []);
  assert.equal((await read("Documents/big/big.txt"))?.[0], "y");

  await files.trash(big.id);
  await files.trash(nul.id);
  assert.deepEqual(await sync.run(), []);
  assert.equal(await read("Documents/big/big.txt"), undefined);
  assert.equal(await read("Documents/big/nul.txt"), undefined);
});

test("binary data written over a file in Linux leaves the PortOS copy alone", async () => {
  const { guest, sync, hostRead, folder } = await setup();
  const id = await folder("bin");

  await files.createFile(id, "a.txt", "text");
  await sync.run();
  await guest.writeFile("Documents/bin/a.txt", "a\0b");

  const issues = await sync.run();

  assert.match(issues.join(), /not copied/);
  assert.equal(await hostRead("/Documents/bin/a.txt"), "text");
});
