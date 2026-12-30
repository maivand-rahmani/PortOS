/**
 * PortOS's Linux: one machine, started with the system, that every terminal window uses
 * and that keeps the files the same as PortOS's.
 */
import { files } from "../files";
import { useOSStore } from "../store/store";

import { createBootLog, createDownloadMeter } from "./boot-log";
import { clear, consoles, receive, type Console, type ConsoleListener } from "./consoles";
import { createGuestFs } from "./guest-fs";
import { createMachine } from "./machine";
import { useLinuxStatus } from "./status";
import { createFileSync } from "./sync";
import type { Machine } from "./v86";

const TICK_MS = 1500;
/** A quiet system is still checked this often, for programs that write without printing. */
const IDLE_MS = 10_000;
const encoder = new TextEncoder();

type Running = { machine: Machine; sync: ReturnType<typeof createFileSync> | null; booted: boolean };

let running: Running | null = null;
let filesChanged = false;
let lastSync = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let watching = false;

const control = (line: string) =>
  running?.booted && running.machine.bus.send("virtio-console0-input-bytes", encoder.encode(`${line}\n`));

const sendSize = ({ port, size }: Console) => control(`size ttyS${port} ${size.rows} ${size.cols}`);

/** Copies changes both ways now. */
export async function syncLinuxFiles() {
  const sync = running?.sync;

  if (!sync) {
    return;
  }

  lastSync = Date.now();
  filesChanged = false;
  consoles.forEach((target) => (target.active = false));

  try {
    useLinuxStatus.setState({ issues: await sync.run() });
  } catch (error) {
    useLinuxStatus.setState({ issues: [error instanceof Error ? error.message : String(error)] });
  }
}

const tick = async () => {
  if (filesChanged || consoles.some((target) => target.active) || Date.now() - lastSync > IDLE_MS) {
    await syncLinuxFiles();
  }

  clearTimeout(timer);
  timer = setTimeout(tick, TICK_MS);
};

const handleRequest = async (line: string) => {
  if (line === "ready") {
    running!.booted = true;
    consoles.forEach(sendSize);
    useLinuxStatus.setState({ phase: "ready", step: "Linux is ready", progress: 100 });
  } else if (line.startsWith("open ")) {
    // The file may be seconds old: a pass may be running that started before it existed.
    await syncLinuxFiles();
    await syncLinuxFiles();

    const node = await files.resolve(line.slice("open ".length));

    if (node) {
      await useOSStore.getState().openNode(node.id);
    }
  }
};

const fail = (machine: Machine | null) => {
  if (!machine || running?.machine === machine) {
    useLinuxStatus.setState({ phase: "failed", step: "Linux couldn't be started" });
  }
};

async function boot() {
  useLinuxStatus.setState({ phase: "starting", step: "Loading the emulator", progress: 2, log: [], issues: [] });

  const machine = await createMachine();
  const current: Running = { machine, sync: null, booted: false };
  let request = "";
  let shellsStarted = false;
  const decoder = new TextDecoder();
  const bootLog = createBootLog(() => {
    shellsStarted = true;
    clear(consoles[0]);
  });

  running = current;
  machine.add_listener("download-progress", createDownloadMeter());
  machine.add_listener("download-error", () => fail(machine));
  // The first port prints the kernel's messages, then becomes a terminal.
  machine.add_listener("serial0-output-byte", (byte) =>
    shellsStarted ? receive(consoles[0], byte) : bootLog(byte),
  );
  machine.add_listener("serial1-output-byte", (byte) => receive(consoles[1], byte));
  machine.add_listener("serial2-output-byte", (byte) => receive(consoles[2], byte));
  machine.add_listener("virtio-console0-output-bytes", (bytes) => {
    const lines = (request + decoder.decode(bytes)).split("\n");

    request = lines.pop()!;
    lines.forEach((line) => void handleRequest(line.trim()));
  });
  machine.add_listener("emulator-loaded", async () => {
    if (running !== current) {
      return;
    }

    useLinuxStatus.setState({ step: "Copying your files into Linux" });
    await files.init();
    current.sync = createFileSync(files, createGuestFs(machine.fs9p));
    // The files are in place before Linux looks for them.
    await syncLinuxFiles();
    machine.run();
    void tick();
  });
}

const start = () => void boot().catch(() => fail(null));

/** Starts Linux, once. Later calls do nothing. */
export function startLinux() {
  if (useLinuxStatus.getState().phase !== "off" || typeof window === "undefined") {
    return;
  }

  if (!watching) {
    watching = true;
    files.subscribe(() => {
      filesChanged = true;
    });
  }

  useLinuxStatus.setState({ phase: "starting" });
  start();
}

export async function restartLinux() {
  const old = running;

  useLinuxStatus.setState({ phase: "starting", step: "Restarting Linux", progress: 0 });
  await syncLinuxFiles();
  clearTimeout(timer);
  running = null;
  await old?.machine.destroy();
  consoles.forEach(clear);
  start();
}

/** Takes a free terminal. Returns null when all three are in use. */
export function attachLinuxConsole(listener: ConsoleListener) {
  const target = consoles.find((entry) => !entry.listener);

  if (!target) {
    return null;
  }

  startLinux();
  target.listener = listener;

  if (target.buffer.length) {
    listener.onOutput(new Uint8Array(target.buffer));
  }

  return {
    type(text: string) {
      target.active = true;

      if (running?.booted) {
        running.machine.serial_send_bytes(target.port, encoder.encode(text));
      }
    },
    resize(rows: number, cols: number) {
      target.size = { rows, cols };
      sendSize(target);
    },
    /** Ends what was running in this terminal, so the next window starts fresh. */
    release() {
      target.listener = null;
      clear(target);
      control(`reset ttyS${target.port}`);
    },
  };
}

export type LinuxConsole = NonNullable<ReturnType<typeof attachLinuxConsole>>;
