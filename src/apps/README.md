# apps

Home for isolated application modules that the OS can load dynamically.

## Expected app structure

- `index.ts`: app metadata and exported `appConfig`, including optional declarative `statusBar` sections for shell actions.
- `ui/`: application-specific interface.
- `model/`: local app state and non-system logic.
- `assets/` or icon files: visual assets for the app.

## Current folders

- `terminal/`: command-line interface for app launching and basic shell commands.
- `docs/`: documentation reader for files in `docs/`.
- `system-info/`: live runtime metrics and process controls using real OS state.
- `calculator/`: expression-based calculator.
- `notes/`: local note-taking workspace.
- `clock/`: multi-timezone clock interface.
- `settings/`: system preferences and wallpaper controls.

Each app folder must include its own `README.md` that explains what the app does and what its internal folders contain.
