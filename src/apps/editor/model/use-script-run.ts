/** Runs the open shell script in the system's Linux and keeps what it printed. */
import { useCallback, useEffect, useRef, useState } from "react";

import { runInLinux } from "@/processes/os/sdk";

export type ScriptRun = { running: true } | { running: false; output: string; failed: boolean; status: string };

const quote = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

export function useScriptRun(path: string | undefined, save: () => Promise<boolean>) {
  const [run, setRun] = useState<{ path: string; state: ScriptRun } | null>(null);
  const controller = useRef<AbortController | null>(null);

  // Closing the window, or opening another file, stops the script.
  useEffect(() => () => controller.current?.abort(), [path]);

  const start = useCallback(async () => {
    // Linux runs the file as saved, so what is on screen has to be saved first.
    if (!path || !(await save())) {
      return;
    }

    const current = new AbortController();
    const show = (state: ScriptRun) => {
      if (controller.current === current) {
        setRun({ path, state });
      }
    };
    const slash = path.lastIndexOf("/");

    controller.current?.abort();
    controller.current = current;
    show({ running: true });

    try {
      const { code, stdout, stderr } = await runInLinux(`bash ${quote(`./${path.slice(slash + 1)}`)}`, {
        cwd: path.slice(0, slash),
        signal: current.signal,
      });

      show({ running: false, output: stdout + stderr, failed: code !== 0, status: `Exit code ${code}` });
    } catch (error) {
      show({ running: false, output: "", failed: true, status: error instanceof Error ? error.message : String(error) });
    }
  }, [path, save]);

  return {
    /** Null until this file has been run. */
    result: run && run.path === path ? run.state : null,
    start,
    stop: () => controller.current?.abort(),
    close: () => {
      controller.current?.abort();
      controller.current = null;
      setRun(null);
    },
  };
}
