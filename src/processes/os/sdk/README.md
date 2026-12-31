# sdk

The only way an app reaches PortOS. An app may import from here, `shared/`, `entities/` and
its own folder. `eslint`, `tests/app-boundaries.test.ts` and `npm run build` refuse anything
else, and the runtime refuses an app that was not made with `defineApp`.

- `define-app.ts`: `defineApp`, which every app's `index.ts` must use.
- `files.ts`: the file service, the file tree, file management and app data.
- `windows.ts`: window state, requests between apps, close guards.
- `system.ts`: settings, running apps, notifications.
- `linux.ts`: `runInLinux` for running commands, a terminal on the system's Linux, its status, and file syncing.
- `index.ts`: all of the above, plus the shell.

## Adding an app

1. Make `src/apps/<name>/` with `index.ts` exporting its `appConfig`, plus `icon.tsx` and `ui/`.
2. That is all. `npm run apps` (run by `dev` and `build`) finds the folder.
3. For a server, add `server/index.ts` with a default `AppServer`: it answers at `/api/apps/<id>/…`.

An app can also live in its own repository and ship through npm: see `packages/sdk/README.md`.
`define-app.ts` and the types come from that package; `host.ts` connects such apps to this system.

- `device.ts`: `useDevice`, and `useBackHandler` in `windows.ts` for the phone's back gesture.
- `useImmersive` in `windows.ts`: the whole phone screen, for video and the like.

Optional fields: `opens` (file extensions, or `text/*`), `opensFolders`, and `commands` for Terminal.

- `useAppRequest` with `openAppWith(id, { request })`: one app asks another to do something.
- `useWindowState`: what the app needs to restore itself, such as a file id. Saved with the desktop layout.
- `useCloseGuard`, `useUnsavedWork`: protect unsaved work.
- `addWindowCleanup`: stop timers or jobs when the window goes away.
