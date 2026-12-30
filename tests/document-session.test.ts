import assert from "node:assert/strict";
import { test } from "node:test";

import { createDocumentSession } from "../src/apps/editor/model/document-session";
import { DIR_IDS } from "../src/processes/os/model/files/defaults";
import { createFileService } from "../src/processes/os/model/files/file-service";
import { createMemoryStorage } from "../src/processes/os/model/files/memory-storage";
import type { FsStorage } from "../src/processes/os/model/files/storage";

async function setup() {
  const inner = createMemoryStorage();
  const disk = { full: false };
  const storage: FsStorage = {
    ...inner,
    run: (mode, work) =>
      inner.run(mode, (tx) =>
        work({
          ...tx,
          putContent: async (content) => {
            if (disk.full) {
              throw Object.assign(new Error("full"), { name: "QuotaExceededError" });
            }

            await tx.putContent(content);
          },
        }),
      ),
  };
  const files = createFileService(storage);

  await files.init();

  const file = await files.createFile(DIR_IDS.documents, "note.md", "one");
  const session = createDocumentSession(files);

  files.subscribe(() => void session.refresh());
  await session.open(file.id);

  const onDisk = async () => (await files.readText(file.id)).content;

  return { files, file, session, disk, onDisk };
}

test("a failed save stays unsaved and can be retried", async () => {
  const { session, disk, onDisk } = await setup();

  session.edit("two");
  disk.full = true;

  assert.equal(await session.save(), false);
  assert.equal(session.isDirty(), true);
  assert.match(session.getState().error!, /space/);
  assert.equal(await onDisk(), "one");

  disk.full = false;
  assert.equal(await session.save(), true);
  assert.equal(session.isDirty(), false);
  assert.equal(await onDisk(), "two");
});

test("edits made during a save are still unsaved", async () => {
  const { session, onDisk } = await setup();

  session.edit("two");

  const saving = session.save();
  // Typed after the write was handed to storage.
  await new Promise<void>((resolve) => {
    const stop = session.subscribe(() => {
      if (session.getState().saving) {
        stop();
        resolve();
      }
    });
  });
  session.edit("three");

  assert.equal(await saving, false);
  assert.equal(session.isDirty(), true);
  assert.equal(await onDisk(), "two");
  assert.equal(await session.save(), true);
  assert.equal(await onDisk(), "three");
});

test("rename while open keeps the document and saves to it", async () => {
  const { files, file, session, onDisk } = await setup();

  session.edit("two");
  await files.rename(file.id, "renamed.md");
  assert.equal(await session.save(), true);

  assert.equal(session.getState().path, "/Documents/renamed.md");
  assert.equal(await onDisk(), "two");
});

test("an outside change reloads a clean buffer and conflicts with a dirty one", async () => {
  const { files, file, session, onDisk } = await setup();

  await files.write(file.id, "theirs");
  await session.refresh();
  assert.equal(session.getState().content, "theirs");

  session.edit("mine");
  await files.write(file.id, "theirs again");
  assert.equal(await session.save(), false);
  assert.equal(session.getState().problem, "conflict");
  assert.equal(await onDisk(), "theirs again");

  assert.equal(await session.overwrite(), true);
  assert.equal(await onDisk(), "mine");
});

test("trashed and deleted files keep the text", async () => {
  const { files, file, session } = await setup();

  session.edit("unsaved");
  await files.trash(file.id);
  assert.equal(await session.save(), false);
  assert.equal(session.getState().problem, "trashed");

  await files.restore(file.id);
  await session.refresh();
  assert.equal(session.getState().problem, null);

  await files.remove(file.id);
  await session.refresh();
  assert.equal(session.getState().problem, "deleted");

  const copy = await session.saveCopy(DIR_IDS.documents);

  assert.equal((await files.readText(copy!)).content, "unsaved");
});

test("typing while a copy is saved is not lost", async () => {
  const { files, file, session } = await setup();

  session.edit("unsaved");
  await files.remove(file.id);
  await session.refresh();

  const copy = session.saveCopy(DIR_IDS.documents);

  queueMicrotask(() => session.edit("unsaved and more"));

  const copyId = await copy;

  assert.equal(session.getState().content, "unsaved and more");
  assert.equal(session.isDirty(), true);
  assert.equal(await session.save(), true);
  assert.equal((await files.readText(copyId!)).content, "unsaved and more");
});
