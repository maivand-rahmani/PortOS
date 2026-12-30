# linux-image

`build.py` builds what the Linux app boots, into `public/linux/`: the Ubuntu kernel, a small initial filesystem with bash and BusyBox, the SeaBIOS firmware and the v86 emulator. Change the packages or the boot script here, run it, and commit the output.
