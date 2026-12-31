import assert from "node:assert/strict";
import { test } from "node:test";

import { DIR_IDS } from "../src/processes/os/model/files/defaults";
import { createFileService } from "../src/processes/os/model/files/file-service";
import { createMemoryStorage } from "../src/processes/os/model/files/memory-storage";
import type { FsStorage } from "../src/processes/os/model/files/storage";

async function setup(storage: FsStorage = createMemoryStorage()) {
  const fs = createFileService(storage);

  await fs.init();

  return fs;
}

const code = (expected: string) => ({ code: expected });

/** Storage whose content writes fail while `broken` is set, like a full disk. */
function failingStorage() {
  const inner = createMemoryStorage();
  const control = { broken: false };
  const storage: FsStorage = {
    ...inner,
    run: (mode, work) =>
      inner.run(mode, (tx) =>
        work({
          ...tx,
          putContent: async (content) => {
            if (control.broken) {
              throw Object.assign(new Error("full"), { name: "QuotaExceededError" });
            }

            await tx.putContent(content);
          },
        }),
      ),
  };

  return { storage, control };
}

test("a file keeps its id, content and version through rename and move", async () => {
  const fs = await setup();
  const file = await fs.createFile(DIR_IDS.documents, "My Note.md", "hello");

  await fs.rename(file.id, "Renamed.md");
  await fs.move(file.id, DIR_IDS.desktop);

  const { node, content } = await fs.readText(file.id);

  assert.equal(await fs.pathOf(file.id), "/Desktop/Renamed.md");
  assert.equal(content, "hello");
  assert.equal(node.version, 1);
});

test("a failed write keeps the old content and the old version", async () => {
  const { storage, control } = failingStorage();
  const fs = await setup(storage);
  const file = await fs.createFile(DIR_IDS.documents, "a.txt", "old");

  control.broken = true;
  await assert.rejects(fs.write(file.id, "new"), code("no-space"));
  await assert.rejects(fs.createFile(DIR_IDS.documents, "b.txt", "x"), code("no-space"));
  control.broken = false;

  const { node, content } = await fs.readText(file.id);

  assert.equal(content, "old");
  assert.equal(node.version, 1);
  assert.equal(await fs.resolve("/Documents/b.txt"), null);
});

test("saving over someone else's change is a conflict", async () => {
  const fs = await setup();
  const file = await fs.createFile(DIR_IDS.documents, "a.txt", "one");

  await fs.write(file.id, "two", { expectedVersion: 1 });
  await assert.rejects(fs.write(file.id, "three", { expectedVersion: 1 }), code("conflict"));
  assert.equal((await fs.readText(file.id)).content, "two");
});

test("concurrent creates and appends don't lose anything", async () => {
  const fs = await setup();
  const names = await Promise.all(
    [1, 2, 3].map(() => fs.createFile(DIR_IDS.documents, "a.txt", "", "rename")),
  );

  assert.deepEqual(names.map((node) => node.name).sort(), ["a 2.txt", "a 3.txt", "a.txt"]);

  await Promise.all(
    ["x", "y", "z"].map((line) => fs.writeFileIn(DIR_IDS.documents, "log", line, { append: true })),
  );

  const log = await fs.resolve("/Documents/log");

  assert.equal((await fs.readText(log!.id)).content, "xyz");
});

test("trash and restore bring a file back to where it was", async () => {
  const fs = await setup();
  const folder = await fs.createDirectory(DIR_IDS.documents, "Work");
  const file = await fs.createFile(folder.id, "a.txt", "keep");

  await fs.trash(file.id);
  assert.equal(await fs.pathOf(file.id), "/Trash/a.txt");
  await fs.restore(file.id);
  assert.equal(await fs.pathOf(file.id), "/Documents/Work/a.txt");

  await fs.trash(folder.id);
  await fs.emptyTrash();
  assert.equal(await fs.stat(file.id), null);
});

test("folders copy with their files, and system folders are protected", async () => {
  const fs = await setup();
  const folder = await fs.createDirectory(DIR_IDS.documents, "Work");

  await fs.createFile(folder.id, "a.txt", "deep");
  await fs.copy(folder.id, DIR_IDS.desktop);

  const copy = await fs.resolve("/Desktop/Work/a.txt");

  assert.equal((await fs.readText(copy!.id)).content, "deep");
  await assert.rejects(fs.move(folder.id, folder.id), code("invalid"));
  await assert.rejects(fs.trash(DIR_IDS.documents), code("protected"));
  await assert.rejects(fs.createFile(DIR_IDS.documents, "a/b"), code("invalid"));
});

test("changes are announced after the commit, with old and new paths", async () => {
  const fs = await setup();
  const file = await fs.createFile(DIR_IDS.documents, "a.txt");
  const seen: string[] = [];

  fs.subscribe(async (change) => {
    seen.push(`${change.type} ${change.paths.join(" ")} ${(await fs.stat(file.id))?.name}`);
  });
  await fs.rename(file.id, "b.txt");

  assert.deepEqual(seen, ["renamed /Documents/a.txt /Documents/b.txt b.txt"]);
});

test("imported bytes come back unchanged, and short text stays editable", async () => {
  const fs = await setup();
  const bytes = new Uint8Array([137, 80, 78, 71, 0, 255, 1]);
  const photo = await fs.importFile(DIR_IDS.downloads, "photo.png", new Blob([bytes]));

  assert.equal(photo.binary, true);
  assert.equal(photo.size, bytes.length);
  assert.equal(photo.mimeType, "image/png");
  assert.deepEqual(new Uint8Array(await (await fs.readBlob(photo.id)).blob.arrayBuffer()), bytes);
  await assert.rejects(fs.readText(photo.id), code("invalid"));
  await assert.rejects(fs.writeFileIn(DIR_IDS.downloads, "photo.png", "x", { append: true }), code("invalid"));

  const copy = await fs.copy(photo.id, DIR_IDS.documents);

  assert.equal((await fs.readBlob(copy.id)).blob.size, bytes.length);

  const exported = (await fs.exportAll()).contents.find((content) => content.nodeId === photo.id);

  assert.equal(exported?.data, Buffer.from(bytes).toString("base64"));

  const note = await fs.importFile(DIR_IDS.downloads, "note.txt", new Blob(["привет"]));

  assert.equal(note.binary, undefined);
  assert.equal((await fs.readText(note.id)).content, "привет");
  assert.equal((await fs.write(photo.id, "now text")).binary, undefined);
});
