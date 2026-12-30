# linux-image

`build.py` builds what PortOS's Linux boots, into `public/linux/`: the Ubuntu kernel, a small initial filesystem with bash and BusyBox, the SeaBIOS firmware and the v86 emulator. Change the packages or the boot script here, run it, and commit the output.

- `init.sh`: boots the machine, starts the three terminals and listens to PortOS.
- `profile.sh`: what each terminal sets up.
- `open.sh`: the `open` command inside Linux.
- `job.sh`: runs a command an app sent.
