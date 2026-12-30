# linux

PortOS's Linux: bash and BusyBox on a Linux kernel, run by the [v86](https://github.com/copy/v86) x86 emulator inside the browser tab. It starts with the system. Nothing runs on a server and it has no network.

- `service.ts`: the one machine, its three terminals, and what it asks PortOS to open.
- `machine.ts`: the emulator and what it boots, from `public/linux/`.
- `boot-log.ts`, `status.ts`: what the startup screen shows.
- `consoles.ts`: what each terminal has printed.
- `jobs.ts`: commands apps run without a terminal (`runInLinux`).
- `sync.ts`: keeps PortOS files and `/mnt/portos` the same. `host.ts` reads the PortOS side, `guest-fs.ts` the emulator's side. `tests/linux-sync.test.ts` runs it against the emulator's real shared folder.

Apps use it through `processes/os/sdk`.

## What is shared

Every folder except the Trash and System appears in `/mnt/portos`.

- A file deleted in Linux goes to the PortOS Trash.
- When both sides changed a file, PortOS keeps the name and the Linux text is saved as `name (Linux copy)`.
- Only text files up to 2 MB are copied to PortOS. New files must be inside a folder such as `Documents`.
- Everything outside `/mnt/portos` lives in memory and is gone when the tab closes.
