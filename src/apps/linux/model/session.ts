/** The terminal, the machine and the file sync of one Linux window, from start to stop. */
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";

import { files } from "@/processes/os/sdk/files";

import { createGuestFs } from "./guest-fs";
import { createMachine, resize, typeInto } from "./machine";
import { createFileSync } from "./sync";
import type { Machine } from "./v86";

const SYNC_EVERY_MS = 1500;

export type LinuxStatus = "starting" | "ready" | "failed";

export type LinuxSession = {
  focus: () => void;
  syncNow: () => Promise<void>;
  /** Syncs one last time, then shuts the machine down. */
  stop: () => void;
};

type Listeners = {
  onStatus: (status: LinuxStatus) => void;
  onIssues: (issues: string[]) => void;
};

export function startSession(screen: HTMLElement, { onStatus, onIssues }: Listeners): LinuxSession {
  const terminal = new Terminal({
    cursorBlink: true,
    fontSize: 12,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    theme: { background: "#1e1e1e", foreground: "#e6e6e6" },
  });
  const fit = new FitAddon();

  terminal.loadAddon(fit);
  terminal.open(screen);
  fit.fit();
  terminal.write("Starting Linux…\r\n");

  let machine: Machine | null = null;
  let sync: ReturnType<typeof createFileSync> | null = null;
  let booted = false;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let output: number[] = [];

  const syncNow = async () => {
    try {
      const issues = await sync?.run();

      if (issues && !stopped) {
        onIssues(issues);
      }
    } catch (error) {
      if (!stopped) {
        onIssues([error instanceof Error ? error.message : String(error)]);
      }
    }
  };

  const keepSyncing = async () => {
    await syncNow();

    if (!stopped) {
      timer = setTimeout(keepSyncing, SYNC_EVERY_MS);
    }
  };

  const show = (byte: number) => {
    if (output.push(byte) > 1) {
      return;
    }

    setTimeout(() => {
      if (stopped) {
        return;
      }

      if (!booted) {
        booted = true;
        terminal.reset();
        onStatus("ready");
      }

      terminal.write(new Uint8Array(output));
      output = [];
    });
  };

  const boot = async () => {
    const created = await createMachine(terminal);

    if (stopped) {
      await created.destroy();
      return;
    }

    machine = created;
    created.add_listener("serial0-output-byte", show);
    created.add_listener("download-error", () => onStatus("failed"));
    created.add_listener("emulator-loaded", async () => {
      if (stopped) {
        return;
      }

      sync = createFileSync(files, createGuestFs(created.fs9p));
      // The files are in place before Linux looks for them.
      await files.init();
      await keepSyncing();

      if (!stopped) {
        created.run();
      }
    });
  };

  void boot().catch(() => onStatus("failed"));

  terminal.onData((data) => machine && typeInto(machine, data));
  terminal.onResize((size) => machine && resize(machine, size));

  const observer = new ResizeObserver(() => {
    // A minimized window has no size to fit.
    if (screen.clientWidth && screen.clientHeight) {
      fit.fit();
    }
  });

  observer.observe(screen);

  return {
    focus: () => terminal.focus(),
    syncNow,
    stop() {
      // A machine that never synced has nothing of the user's to save.
      const last = sync ? sync.run().catch(() => undefined) : Promise.resolve();

      stopped = true;
      clearTimeout(timer);
      observer.disconnect();
      terminal.dispose();
      void last.then(() => machine?.destroy());
    },
  };
}
