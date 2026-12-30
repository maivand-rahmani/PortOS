/**
 * The three terminals of the machine. Each keeps its output, so a window that opens later
 * shows the prompt that is already there.
 */
const KEPT_BYTES = 100_000;

export type ConsoleListener = {
  onOutput: (bytes: Uint8Array) => void;
  /** The terminal was started over: clear the screen. */
  onReset: () => void;
};

export type Console = {
  port: number;
  buffer: number[];
  pending: number[];
  listener: ConsoleListener | null;
  size: { rows: number; cols: number };
  /** Something was typed or printed since the last file sync. */
  active: boolean;
};

export const consoles: Console[] = [0, 1, 2].map((port) => ({
  port,
  buffer: [],
  pending: [],
  listener: null,
  size: { rows: 24, cols: 80 },
  active: false,
}));

export function receive(target: Console, byte: number) {
  target.active = true;
  target.buffer.push(byte);

  if (target.buffer.length > KEPT_BYTES) {
    target.buffer.splice(0, KEPT_BYTES / 2);
  }

  // One write for everything that arrived in the same turn.
  if (target.listener && target.pending.push(byte) === 1) {
    setTimeout(() => {
      target.listener?.onOutput(new Uint8Array(target.pending));
      target.pending = [];
    });
  }
}

export function clear(target: Console) {
  target.buffer = [];
  target.pending = [];
  target.listener?.onReset();
}
