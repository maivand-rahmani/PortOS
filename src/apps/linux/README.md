# linux

A real Linux shell: bash and BusyBox on a Linux kernel, run by the [v86](https://github.com/copy/v86) x86 emulator inside the browser tab. Nothing runs on a server, and the machine has no network.

- `commands.ts`: `bash` in Terminal opens this app.
- `model/machine.ts`: the emulator and what it boots, from `public/linux/`.
- `model/session.ts`: one window's terminal, machine and sync, from start to stop.
- `model/sync.ts`: keeps PortOS files and `/mnt/portos` the same. `host.ts` reads the PortOS side, `guest-fs.ts` the emulator's side.
- `ui/linux-app.tsx`: the window.

## What is shared

Every folder except the Trash and System appears in `/mnt/portos`, and changes travel both ways within a couple of seconds.

- A file deleted in Linux goes to the PortOS Trash.
- When both sides changed a file, PortOS keeps the name and the Linux text is saved as `name (Linux copy)`.
- Only text files up to 2 MB are copied to PortOS. New files must be inside a folder such as `Documents`.
- Everything outside `/mnt/portos` lives in memory and is gone when the window closes.
