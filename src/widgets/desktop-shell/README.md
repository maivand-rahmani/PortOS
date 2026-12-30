# desktop-shell

macOS-style desktop shell widget for the main Portfolio OS page.

## Folders and files

- `index.ts`: public export for the desktop shell widget.
- `model/`: shell-level state orchestration, constants, derived desktop data, and status bar command modeling.
- `ui/`: visual shell components such as the dock, persistent status bar, icons, wallpaper, boot overlay, windows, and notification surfaces.

This widget composes the desktop experience from smaller files instead of keeping shell logic in one large component. It now also owns the persistent system status bar, and notification presentation surfaces that keep system actions and updates visible on first load.
