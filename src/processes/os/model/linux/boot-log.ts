/** Turns what Linux prints while starting into the lines and progress of the startup screen. */
import { DOWNLOAD_BYTES } from "./machine";
import { useLinuxStatus } from "./status";
import type { DownloadProgress } from "./v86";

const LINES = 6;
/** Where the bar is after the download, and after the kernel's own messages. */
const DOWNLOADED = 60;
const KERNEL_DONE = 80;
const OWN_STEPS: Record<string, number> = {
  "loading file system drivers": 85,
  "mounting your files at /mnt/portos": 90,
  "starting the shells": 95,
};

const advance = (progress: number) => Math.max(useLinuxStatus.getState().progress, Math.round(progress));

export function createDownloadMeter() {
  const loaded = new Map<string, number>();
  const all = Object.values(DOWNLOAD_BYTES).reduce((sum, bytes) => sum + bytes, 0);

  return (event: DownloadProgress) => {
    loaded.set(event.file_name, event.loaded);

    const bytes = Math.min(all, [...loaded.values()].reduce((sum, value) => sum + value, 0));
    const megabytes = (value: number) => (value / 1_000_000).toFixed(1);

    useLinuxStatus.setState({
      step: `Downloading Linux: ${megabytes(bytes)} of ${megabytes(all)} MB`,
      progress: advance((bytes / all) * DOWNLOADED),
    });
  };
}

/** Collects bytes into lines and reports each one. `onShells` runs when the terminals start. */
export function createBootLog(onShells: () => void) {
  let line = "";

  return (byte: number) => {
    if (byte !== 10) {
      line += byte === 13 ? "" : String.fromCharCode(byte);
      return;
    }

    const text = line.replace(/^\[\s*[\d.]+\]\s*/, "");
    const own = text.startsWith("portos: ") ? text.slice("portos: ".length) : null;
    const { progress, log } = useLinuxStatus.getState();

    line = "";
    useLinuxStatus.setState({
      step: own ? `Linux is ${own}` : "Starting the Linux kernel",
      progress: own ? advance(OWN_STEPS[own] ?? progress) : advance(Math.min(KERNEL_DONE, Math.max(progress, DOWNLOADED) + 0.6)),
      log: [...log, text].slice(-LINES),
    });

    if (own === "starting the shells") {
      onShells();
    }
  };
}
