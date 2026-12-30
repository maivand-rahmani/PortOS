/** Creates the emulator and loads what it boots, all from /linux/. */
import type { Machine } from "./v86";

const MEMORY_BYTES = 128 * 1024 * 1024;
const EMULATOR = "/linux/libv86.mjs";
/** Sizes of the downloaded files, for progress when the server doesn't send a length. */
export const DOWNLOAD_BYTES = { bios: 131072, vmlinuz: 7718208, initrd: 2626279 };

export async function createMachine(): Promise<Machine> {
  // Loaded as it is, not bundled: the emulator has Node-only branches a bundler can't follow.
  const { V86 } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ EMULATOR)) as {
    V86: new (options: Record<string, unknown>) => Machine;
  };

  return new V86({
    wasm_path: "/linux/v86.wasm",
    memory_size: MEMORY_BYTES,
    bios: { url: "/linux/bios.bin" },
    bzimage: { url: "/linux/vmlinuz" },
    initrd: { url: "/linux/initrd.gz" },
    // Kernel messages are shown on the startup screen.
    cmdline: "console=ttyS0 tsc=reliable mitigations=off random.trust_cpu=on",
    filesystem: {},
    // Three serial ports are three terminals; the virtio console carries PortOS's requests.
    uart1: true,
    uart2: true,
    virtio_console: true,
    autostart: false,
    disable_keyboard: true,
    disable_mouse: true,
    disable_speaker: true,
  });
}
