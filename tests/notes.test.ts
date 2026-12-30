import assert from "node:assert/strict";
import { test } from "node:test";

import { createNotesSaver } from "../src/apps/notes/model/notes-saver";
import { createNoteItem, readStoredNotes, saveNote } from "../src/apps/notes/model/notes-storage";
import { files } from "../src/processes/os/model/files";

test("a note deleted while its first save runs stays deleted", async () => {
  await files.init();

  const saver = createNotesSaver();
  const note = createNoteItem(0);

  saver.change(note);

  const saving = saver.flush();

  await Promise.resolve();
  saver.remove(note);
  await saving;
  await saver.flush();

  assert.deepEqual((await readStoredNotes()).filter((entry) => entry.id === note.id), []);
});

test("a conflict copy gets its own id", async () => {
  await files.init();

  const first = await saveNote(createNoteItem(1));

  await saveNote({ ...first, body: "theirs" });

  const mine = await saveNote({ ...first, body: "mine" });
  const stored = await readStoredNotes();

  assert.notEqual(mine.id, first.id);
  assert.equal(stored.find((note) => note.id === first.id)?.body, "theirs");
  assert.equal(stored.find((note) => note.id === mine.id)?.body, "mine");
});
