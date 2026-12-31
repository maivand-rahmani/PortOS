# apps

Home for isolated application modules that the OS can load dynamically.

## Expected app structure

- `index.ts`: app metadata and exported `appConfig`.
- `ui/`: application-specific interface.
- `model/`: local app state and non-system logic.
- `assets/` or icon files: visual assets for the app.

## Phones

Every app window is a CSS container: lay out with `@max-xl:` and friends, not viewport sizes.
A phone shows one app full screen. See "Phones" in `docs/style/README.md`.

## Generated files

`*.generated.*` are written by `scripts/app-registry.ts`: the app and server lists, and what
installed app packages need. Commit them; never edit them.

## Current folders

- `files/`: file manager.
- `editor/`: text and Markdown editor.
- `terminal/`: bash on the system's Linux, and the PortOS shell for apps and windows.
- `docs/`: documentation reader for files in `docs/`.
- `system-info/`: running processes and open windows.
- `calculator/`: expression-based calculator.
- `notes/`: local note-taking workspace.
- `clock/`: world clock, planner, stopwatch, and timer.
- `settings/`: system preferences and wallpaper controls.
- `beam/`: send files and text directly to another device.
- `watch-together/`: Couch, watching videos in sync with friends.
- `rewind/`: year in review of a Telegram or WhatsApp chat, computed on the device.

Each app folder must include its own `README.md` that explains what the app does and what its internal folders contain.
