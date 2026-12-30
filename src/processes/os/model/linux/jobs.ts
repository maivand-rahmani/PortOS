/** Commands apps run in Linux without a terminal. */
import { PRIVATE_FOLDER, type GuestFs } from "./guest-fs";

export type LinuxRunOptions = {
  /** The PortOS folder to run in. */
  cwd?: string;
  /** Text the command reads as its standard input. */
  input?: string;
  /** The command is stopped after this long. */
  timeoutMs?: number;
  signal?: AbortSignal;
};

export type LinuxRunResult = {
  /** The exit code. 0 means success. */
  code: number;
  stdout: string;
  stderr: string;
};

const DEFAULT_TIMEOUT_MS = 60_000;
let nextJob = 0;

export function createJobs(disk: GuestFs, send: (line: string) => void) {
  const waiting = new Map<string, (failure?: Error) => void>();

  const finished = (id: string, { timeoutMs = DEFAULT_TIMEOUT_MS, signal }: LinuxRunOptions) =>
    new Promise<void>((resolve, reject) => {
      const settle = (failure?: Error) => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        waiting.delete(id);

        if (failure) {
          reject(failure);
        } else {
          resolve();
        }
      };
      const stop = (failure: Error) => {
        send(`cancel ${id}`);
        settle(failure);
      };
      const abort = () => stop(new DOMException("The command was stopped.", "AbortError"));
      const timer = setTimeout(() => stop(new Error("The command took too long and was stopped.")), timeoutMs);

      waiting.set(id, settle);
      signal?.addEventListener("abort", abort, { once: true });
    });

  return {
    async run(command: string, options: LinuxRunOptions = {}): Promise<LinuxRunResult> {
      options.signal?.throwIfAborted();

      const id = String((nextJob += 1));
      const folder = `${PRIVATE_FOLDER}/${id}`;

      try {
        await disk.writeFile(`${folder}/command`, `${command}\n`);
        await disk.writeFile(`${folder}/input`, options.input ?? "");
        await disk.writeFile(`${folder}/cwd`, `/mnt/portos${options.cwd ?? "/Documents"}`);
        // It may have been cancelled while the files were written.
        options.signal?.throwIfAborted();

        const done = finished(id, options);

        send(`run ${id}`);
        await done;

        return {
          code: Number(await disk.readOutput(`${folder}/code`)),
          stdout: await disk.readOutput(`${folder}/out`),
          stderr: await disk.readOutput(`${folder}/err`),
        };
      } finally {
        disk.discard(folder);
      }
    },

    /** Linux reported that a job ended. */
    done: (id: string) => waiting.get(id)?.(),

    /** Linux is going away: nothing still running will finish. */
    abandon: () => waiting.forEach((settle) => settle(new Error("Linux stopped before the command finished."))),
  };
}
