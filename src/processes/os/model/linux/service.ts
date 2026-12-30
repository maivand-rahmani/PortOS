/**
 * PortOS's Linux: one machine, started with the system, that every terminal window uses
 * and that keeps the files the same as PortOS's.
 */
import { files } from "../files";
import { useOSStore } from "../store/store";

import { createBootLog, createDownloadMeter } from "./boot-log";
import { clear, consoles, receive, type Console, type ConsoleListener } from "./consoles";
import { createGuestFs } from "./guest-fs";
import { createJobs, type LinuxRunOptions, type LinuxRunResult } from "./jobs";
import { createMachine } from "./machine";
import { useLinuxStatus } from "./status";
import { createFileSync } from "./sync";
import type { Machine } from "./v86";

const TICK_MS = 1500;
const QUIET_MS = 300;
/** A quiet system is still checked this often, for programs that write without printing. */
const IDLE_MS = 10_000;
const encoder = new TextEncoder();

type Running = {
  machine: Machine;
  sync: ReturnType<typeof createFileSync> | null;
  jobs: ReturnType<typeof createJobs> | null;
  booted: boolean;
};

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

/** A pass that is running may have started before the latest change, so this waits for the next. */
const syncLatest = async () => {
  await syncLinuxFiles();
  await syncLinuxFiles();
};

let soon: ReturnType<typeof setTimeout> | undefined;

/** Syncs right after a terminal goes quiet, so a reload just after a command loses nothing. */
const syncWhenQuiet = () => {
  clearTimeout(soon);
  soon = setTimeout(() => void syncLinuxFiles(), QUIET_MS);
};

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
  } else if (line.startsWith("done ")) {
    running?.jobs?.done(line.slice("done ".length));
  } else if (line.startsWith("open ")) {
    await syncLatest();

    const node = await files.resolve(line.slice("open ".length));

    if (node) {
      await useOSStore.getState().openNode(node.id);
    }
  }
};

const fail = (machine: Machine | null) => {
  if (!machine || running?.machine === machine) {
    running?.jobs?.abandon();
    useLinuxStatus.setState({ phase: "failed", step: "Linux couldn't be started" });
  }
};

const print = (port: number, byte: number) => {
  receive(consoles[port], byte);
  syncWhenQuiet();
};

async function boot() {
  useLinuxStatus.setState({ phase: "starting", step: "Loading the emulator", progress: 2, log: [], issues: [] });

  const machine = await createMachine();
  const current: Running = { machine, sync: null, jobs: null, booted: false };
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
    shellsStarted ? print(0, byte) : bootLog(byte),
  );
  machine.add_listener("serial1-output-byte", (byte) => print(1, byte));
  machine.add_listener("serial2-output-byte", (byte) => print(2, byte));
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
    const disk = createGuestFs(machine.fs9p);

    current.sync = createFileSync(files, disk);
    current.jobs = createJobs(disk, control);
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
  old?.jobs?.abandon();
  clearTimeout(timer);
  running = null;
  await old?.machine.destroy();
  consoles.forEach(clear);
  start();
}

const whenReady = (signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const settle = (end: () => void) => {
      unsubscribe();
      signal?.removeEventListener("abort", abort);
      end();
    };
    const abort = () => settle(() => reject(new DOMException("The command was stopped.", "AbortError")));
    const check = () => {
      const { phase } = useLinuxStatus.getState();

      if (phase === "ready") {
        settle(resolve);
      } else if (phase === "failed") {
        settle(() => reject(new Error("Linux couldn't be started.")));
      }
    };
    const unsubscribe = useLinuxStatus.subscribe(check);

    signal?.addEventListener("abort", abort, { once: true });
    check();
  });

/**
 * Runs a bash command without a terminal, on the PortOS files as they are now. What it
 * changed is back in PortOS when the promise resolves.
 */
export async function runInLinux(command: string, options: LinuxRunOptions = {}): Promise<LinuxRunResult> {
  startLinux();
  await whenReady(options.signal);
  await syncLatest();

  const jobs = running?.jobs;

  if (!jobs) {
    throw new Error("Linux is restarting. Try again in a moment.");
  }

  const result = await jobs.run(command, options);

  await syncLatest();

  return result;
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
