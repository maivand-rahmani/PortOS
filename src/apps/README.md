# apps

Home for isolated application modules that the OS can load dynamically.

## Expected app structure

- `index.ts`: app metadata and exported `appConfig`.
- `ui/`: application-specific interface.
- `model/`: local app state and non-system logic.
- `assets/` or icon files: visual assets for the app.

## Current folders

- `files/`: file manager.
- `editor/`: text and Markdown editor.
- `terminal/`: command-line interface for app launching and basic shell commands.
- `linux/`: real bash on a Linux kernel in the browser, with PortOS files mounted.
- `docs/`: documentation reader for files in `docs/`.
- `system-info/`: running processes and open windows.
- `calculator/`: expression-based calculator.
- `notes/`: local note-taking workspace.
- `clock/`: world clock, planner, stopwatch, and timer.
- `settings/`: system preferences and wallpaper controls.
- `watch-together/`: watch a YouTube video in sync with friends.

Each app folder must include its own `README.md` that explains what the app does and what its internal folders contain.
