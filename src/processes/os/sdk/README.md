# sdk

The public API for apps: files, windows, notifications and commands. Apps import from here
and not from the store.

## Adding an app

1. Make `src/apps/<name>/` with `index.ts` exporting its `appConfig`, plus `icon.tsx` and `ui/`.
2. Add it to the list in `src/apps/index.ts`.

Optional fields: `opens` (file extensions, or `text/*`), `opensFolders`, and `commands` for Terminal.

- `useWindowState`: what the app needs to restore itself, such as a file id. Saved with the desktop layout.
- `useCloseGuard`, `useUnsavedWork`: protect unsaved work.
- `addWindowCleanup`: stop timers or jobs when the window goes away.
