/**
 * The system's Linux, for apps.
 *
 *   const { code, stdout } = await runInLinux("wc -w < essay.md", { cwd: "/Documents" });
 *
 * The command sees the PortOS files under /mnt/portos, as they are now, and its changes
 * are in PortOS when the promise resolves. Files it deletes go to the Trash.
 */
export {
  attachLinuxConsole,
  restartLinux,
  runInLinux,
  syncLinuxFiles,
  useLinuxStatus,
  type LinuxConsole,
  type LinuxRunOptions,
  type LinuxRunResult,
} from "../model/linux";
