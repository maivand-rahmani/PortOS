# desktop-shell

macOS-style desktop shell widget for the main PortOS page.

## Folders and files

- `index.ts`: public export for the desktop shell widget.
- `model/`: shell-level state orchestration, constants, and derived desktop data.
- `ui/`: visual shell components such as the dock, menu bar, icons, wallpaper, boot overlay, windows, and notification surfaces.

This widget composes the desktop experience from smaller files instead of keeping shell logic in one large component. It now also owns the menu bar and notification presentation surfaces that keep system actions and updates visible on first load.
