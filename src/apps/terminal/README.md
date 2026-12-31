# terminal

Terminal, with two sides chosen in its toolbar:

- **Linux** (default): bash on the system's Linux (`processes/os/model/linux`), with PortOS files in `/mnt/portos`. `open <file>` opens a file in its PortOS app. Three windows can use it at once.
- **PortOS**: the PortOS shell (`processes/os/model/shell`), which also runs commands registered by apps and controls windows and processes. Commands suggested by other apps are typed here.

## Folders and files

- `index.ts`: app metadata and lazy loader.
- `commands.ts`: `bash` in the PortOS shell switches to Linux.
- `model/`: the PortOS shell session and history, and the Linux terminal's drawing.
- `ui/`: the window and its two sides.

PortOS shell history persists to `/System/apps/terminal/history.json`.

On touch screens, `ui/terminal-keys.tsx` adds the keys a phone keyboard lacks.
