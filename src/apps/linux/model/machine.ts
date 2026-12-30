/** Starts the Linux virtual machine. Everything it needs is served from /linux/. */
import type { Machine } from "./v86";

const MEMORY_BYTES = 128 * 1024 * 1024;
const encoder = new TextEncoder();

export type TerminalSize = { rows: number; cols: number };

const EMULATOR = "/linux/libv86.mjs";

export async function createMachine({ rows, cols }: TerminalSize): Promise<Machine> {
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
    cmdline: `console=ttyS0 quiet loglevel=0 tsc=reliable mitigations=off random.trust_cpu=on portos.rows=${rows} portos.cols=${cols}`,
    filesystem: {},
    // The second serial port carries the window size.
    uart1: true,
    autostart: false,
    disable_keyboard: true,
    disable_mouse: true,
    disable_speaker: true,
  });
}

export const typeInto = (machine: Machine, text: string) => machine.serial_send_bytes(0, encoder.encode(text));

export const resize = (machine: Machine, { rows, cols }: TerminalSize) =>
  machine.serial_send_bytes(1, encoder.encode(`${rows} ${cols}\n`));
