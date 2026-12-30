# model

Shell-level model layer for the desktop widget.

## Files

- `desktop-shell.constants.ts`: desktop spacing, boot sequence, and shell motion presets.
- `desktop-shell.layout.ts`: icon layout and dock-state helpers.
- `desktop-shell.types.ts`: shared shell types used by the UI folders.
- `use-system-shortcuts.ts`: central shell-level execution for configurable system shortcuts across combo and sequence bindings.
- `use-desktop-shell.ts`: composes the hooks below into one object for the desktop root.
- `use-desktop-bounds.ts`: measures the desktop and converts pointer positions.
- `use-desktop-items.ts`: files and folders on the desktop, their layout, opening, and dragging.
- `use-desktop-rename.ts`: inline renaming of a desktop item.
- `use-workspace-view.ts`: windows grouped by space, ready to render.
- `use-split-view.ts`: split-view picker and divider.
- `use-dock.ts`: Dock items and the Dock menu.
- `use-session-persistence.ts`: saves the session after changes.
- `use-system-events.ts`: browser events the shell reacts to.
- `use-file-drop.ts`: dropping desktop files onto app windows.
- `use-fullscreen-chrome.ts`: shows the menu bar and Dock at screen edges in fullscreen.
- `use-notification-center.ts`: notification panel state.
- `use-shell-overlays.ts`: wires Spotlight, the app switcher, and Mission Control.
- `use-mission-control-keys.ts`: keyboard control of Mission Control.
- `use-menu-bar.ts`, `menu-bar.types.ts`: menus for the active app.
- `use-status-items.ts`: clock, battery, and network state for the menu bar.
- `keyboard-target.ts`: tells whether a key press belongs to a text field.
- `use-desktop-selection.ts`: macOS-style multi-selection hook with Cmd+toggle, Shift+range, and click-to-select behaviors backed by `desktopSelections: string[]`.
- `use-boot-sequence.ts`: extracted boot phase state machine managing the 5-phase cinematic boot sequence (off → power-on → logo → init → reveal → ready) with fast-boot on revisit.
- `use-desktop-pointer-events.ts`: extracted pointer event handler with requestAnimationFrame gating for window drag, resize, file drag, icon drag, and split-view resize.
- `use-embedded-pages.ts`: raises a window when the website inside its iframe is pressed, and keeps dragging and resizing working over such a page.
- `use-app-switcher.ts`: app switcher interaction hook for cycling and activating running apps from a shell-level overlay.
- `use-mission-control.ts`: Mission Control overview state for highlighted spaces and keyboard-confirmed selection.

The shell model now also owns shell-level launch flows such as cycling running apps through the app switcher overlay, switching virtual desktops, driving Mission Control and split-view selection, and debounced session persistence once the desktop is hydrated.

Keep desktop coordination logic here so UI components stay small and focused.
- `use-launch-link.ts`: opens the app a `/?open=<app id>` link asks for, with the other query values as its request.
- `use-glass-preferences.ts`: tint, accent and theme for the liquid glass.
