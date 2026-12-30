# tests

Run with `npm test`.

- `app-boundaries.test.ts`: apps use only the SDK. `npm run build` runs it first. They use in-memory storage.

- `file-service.test.ts`: ids, atomic writes, conflicts, Trash.
- `document-session.test.ts`: saving, failed saves, outside changes.
- `shell.test.ts`: quoting, pipes, redirects, exit codes, Ctrl+C.
- `notes.test.ts`: deleting during a first save, conflict copies.
- `linux-sync.test.ts`: the two-way file sync with Linux, on the emulator's real shared folder.
- `linux-jobs.test.ts`: boots the shipped Linux and runs commands the way apps do.
- `watch-together.test.ts`: YouTube links, waiting for everyone, skip, reconnect, host-only control.
