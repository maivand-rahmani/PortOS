# files

The one file service. Only code here writes to IndexedDB (`portos-fs`).

- `file-service.ts`: create, read, write, rename, move, copy, trash, restore. Each change is one transaction.
- `index.ts`: the shared `files` instance, with cross-tab change messages.
- `storage.ts`, `idb-storage.ts`, `memory-storage.ts`: the storage interface and its two backends.
- `tree.ts`: paths and lookups over the node list.
- `defaults.ts`: folders every disk has.
- `errors.ts`: `FsError` and its codes.
- `path-files.ts`: read and write by path, for settings files.
- `migrations.ts`: one-time moves of older data.

## Rules

- A file's id never changes. Rename and move keep it, so open documents follow.
- A file holds text or bytes. `importFile` adds bytes from outside (`binary: true` unless they are short UTF-8 text); `readBlob` reads any file, `readText` refuses bytes. Linux only gets text files.
- `version` counts content changes. `write` with `expectedVersion` fails with `conflict` if someone else saved.
- A document is saved only when the exact text on screen is on disk.
- User documents live in `/Documents` and `/Desktop`. App settings live in `/System`.

## When an open file changes

| What happened | What the editor does |
| --- | --- |
| Changed elsewhere, no unsaved edits | Shows the new text |
| Changed elsewhere, unsaved edits | Asks: use theirs or keep mine |
| Moved to Trash | Stops saving and offers Put Back |
| Deleted for good | Keeps the text and offers Save a Copy |
| Renamed or moved | Follows the file |
