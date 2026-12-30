"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  addWindowCleanup,
  completeLine,
  DIR_IDS,
  files,
  HOME,
  shell,
  useWindowState,
  type ShellSession,
} from "@/processes/os/sdk";

import { appendHistory, loadHistory, saveHistory } from "./history";

export type TerminalEntry = { id: number; kind: "command" | "output" | "error"; text: string };

type SavedSession = {
  cwdId: string;
  env: Record<string, string>;
  /** A command another app suggests. It is typed in, not run. */
  prefill: string | null;
};

const SCROLLBACK = 500;
let entryId = 0;

/** A running command: how to stop it, and who is waiting for typed input. */
type Job = { controller: AbortController; input: string[]; waiting: ((line: string | null) => void) | null };

export function useTerminal(windowId: string) {
  const [saved, save] = useWindowState<SavedSession>(windowId);
  const [session] = useState<ShellSession>(() => ({
    cwdId: saved.cwdId ?? DIR_IDS.documents,
    env: saved.env ?? { HOME, USER: "guest" },
    status: 0,
  }));
  const [entries, setEntries] = useState<TerminalEntry[]>([]);
  const [value, setValue] = useState("");
  const [cwd, setCwd] = useState(HOME);
  const [running, setRunning] = useState(false);
  const history = useRef<string[]>([]);
  const historyIndex = useRef<number | null>(null);
  const job = useRef<Job | null>(null);

  const print = useCallback((kind: TerminalEntry["kind"], text: string) => {
    if (!text) {
      return;
    }

    setEntries((current) => {
      const last = current.at(-1);

      // Output streams into one block until something else is printed.
      return last && last.kind === kind && kind !== "command" && last.text.length < 20_000
        ? [...current.slice(0, -1), { ...last, text: last.text + text }]
        : [...current.slice(-SCROLLBACK), { id: (entryId += 1), kind, text }];
    });
  }, []);

  const prompt = `${session.env.USER ?? "guest"}@portos:${cwd === HOME ? "~" : cwd}$ `;

  const refreshCwd = useCallback(() => shell.cwdPath(session).then(setCwd), [session]);

  useEffect(() => {
    void refreshCwd();
    // The directory can be renamed or deleted by anything else.
    return files.subscribe(() => void refreshCwd());
  }, [refreshCwd]);

  useEffect(() => {
    void loadHistory().then((stored) => {
      history.current = stored;
    });
  }, []);

  if (saved.prefill) {
    setValue(saved.prefill);
    save({ prefill: null });
  }

  // Closing or force quitting the window stops what is running.
  useEffect(() => addWindowCleanup(windowId, () => job.current?.controller.abort()), [windowId]);

  const run = useCallback(
    async (line: string) => {
      const current: Job = { controller: new AbortController(), input: [], waiting: null };

      job.current = current;
      setRunning(true);
      print("command", `${prompt}${line}`);

      if (line.trim()) {
        history.current = appendHistory(history.current, line);
        void saveHistory(history.current).catch(() => print("error", "portos: history could not be saved\n"));
      }

      try {
        if (line.trim() === "clear") {
          setEntries([]);
        } else if (line.trim() === "history") {
          print("output", history.current.map((entry, index) => `${index + 1}  ${entry}\n`).join(""));
        } else {
          await shell.run(
            line,
            session,
            {
              stdout: (text) => print("output", text),
              stderr: (text) => print("error", text),
              readLine: () =>
                new Promise((resolve) => {
                  if (current.controller.signal.aborted) {
                    resolve(null);
                  } else if (current.input.length) {
                    resolve(current.input.shift()!);
                  } else {
                    current.waiting = resolve;
                  }
                }),
            },
            current.controller.signal,
          );
        }
      } catch (error) {
        print("error", `portos: ${error instanceof Error ? error.message : "failed"}\n`);
      } finally {
        job.current = null;
        setRunning(false);
        save({ cwdId: session.cwdId, env: { ...session.env } });
        void refreshCwd();
      }
    },
    [print, prompt, refreshCwd, save, session],
  );

  const answer = (line: string | null) => {
    const current = job.current;

    if (!current) {
      return;
    }

    if (current.waiting) {
      current.waiting(line);
      current.waiting = null;
    } else if (line !== null) {
      current.input.push(line);
    }
  };

  const submit = () => {
    const line = value;

    setValue("");
    historyIndex.current = null;

    if (job.current) {
      print("command", line);
      answer(line);
    } else {
      void run(line);
    }
  };

  const interrupt = () => {
    print("command", `${job.current ? "" : prompt}${value}^C`);
    setValue("");
    job.current?.controller.abort();
    answer(null);
  };

  const endOfInput = () => answer(null);

  const recall = (direction: -1 | 1) => {
    const commands = history.current;

    if (!commands.length || (historyIndex.current === null && direction === 1)) {
      return;
    }

    const next = historyIndex.current === null ? commands.length - 1 : Math.max(0, historyIndex.current + direction);

    historyIndex.current = next >= commands.length ? null : next;
    setValue(commands[next] ?? "");
  };

  const complete = async () => {
    if (job.current) {
      return;
    }

    const completion = await completeLine(value, shell, session, files);

    setValue(completion.line);

    if (completion.options.length > 1) {
      print("command", `${prompt}${value}`);
      print("output", `${completion.options.join("  ")}\n`);
    }
  };

  return {
    entries,
    value,
    prompt: running ? "" : prompt,
    setValue: (next: string) => {
      historyIndex.current = null;
      setValue(next);
    },
    submit,
    interrupt,
    endOfInput,
    running,
    recall,
    complete,
    clear: () => setEntries([]),
  };
}
