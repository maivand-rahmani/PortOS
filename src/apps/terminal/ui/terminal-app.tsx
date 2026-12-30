"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { AppComponentProps } from "@/entities/app";
import { useOSStore } from "@/processes";
import {
  closeWindowById,
  cn,
  focusWindowById,
  getRuntimeSnapshot,
  maximizeWindowById,
  minimizeWindowById,
  openAppById,
  restoreWindowById,
  TERMINAL_EXTERNAL_REQUEST_EVENT,
  terminateProcessById,
  type TerminalExternalRequestDetail,
} from "@/shared/lib";
import { runTerminalCommand } from "@/shared/lib/app-data/app-logic";

import {
  buildCommandSuggestions,
  buildTerminalBridgeMessage,
  createInitialTerminalHistory,
  createTerminalEntry,
  loadRecentTerminalCommands,
  pushCommandHistory,
  readPendingTerminalExternalRequest,
  saveRecentTerminalCommands,
  subscribeToRecentTerminalCommands,
  type TerminalEntry,
} from "../model/terminal-session";

const PROMPT_USER = "guest@portos";
const BASE_COMMANDS = [
  "help",
  "pwd",
  "ls",
  "cd",
  "cat",
  "echo",
  "date",
  "clear",
  "whoami",
  "apps",
  "open",
  "tree",
  "mkdir",
  "touch",
  "rm",
  "mv",
  "cp",
  "ps",
  "windows",
  "sysinfo",
  "focus",
  "minimize",
  "maximize",
  "restore",
  "close",
  "kill",
] as const;

function Prompt({ path }: { path: string }) {
  return (
    <>
      <span className="font-bold text-[#5af78e]">{PROMPT_USER}</span>:
      <span className="font-bold text-[#57c7ff]">{path}</span>$
    </>
  );
}

/** Colours the prompt of a command that is already in the scrollback. */
function PromptLine({ text }: { text: string }) {
  const match = text.match(/^[^:]+:([^$]*)\$ ([\s\S]*)$/);

  return match ? (
    <>
      <Prompt path={match[1]} /> {match[2]}
    </>
  ) : (
    text
  );
}

export function TerminalApp({ processId, windowId }: AppComponentProps) {
  const apps = useOSStore((state) => state.apps);
  const activeWindowId = useOSStore((state) => state.activeWindowId);
  const [value, setValue] = useState("");
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [currentPath, setCurrentPath] = useState("/");
  const [history, setHistory] = useState<TerminalEntry[]>(() => createInitialTerminalHistory(processId));
  const commandHistoryRef = useRef<string[]>([]);
  const historyContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const skipNextRecentCommandsSyncRef = useRef(false);

  const availableApps = useMemo(
    () => apps.map((app) => ({ id: app.id, name: app.name, description: app.description })),
    [apps],
  );

  const commandSuggestions = useMemo(
    () => buildCommandSuggestions(BASE_COMMANDS, availableApps.map((app) => app.id), value),
    [availableApps, value],
  );

  useEffect(() => {
    const container = historyContainerRef.current;
    if (!container) {
      return;
    }

    container.scrollTo({ top: container.scrollHeight });
  }, [history]);

  useEffect(() => {
    if (activeWindowId === windowId) {
      inputRef.current?.focus();
    }
  }, [activeWindowId, windowId]);

  useEffect(() => {
    let disposed = false;

    void loadRecentTerminalCommands().then((stored) => {
      if (disposed) {
        return;
      }
      commandHistoryRef.current = stored;
    });

    const unsubscribe = subscribeToRecentTerminalCommands(() => {
      if (skipNextRecentCommandsSyncRef.current) {
        skipNextRecentCommandsSyncRef.current = false;
        return;
      }

      void loadRecentTerminalCommands().then((stored) => {
        if (disposed) {
          return;
        }
        commandHistoryRef.current = stored;
      });
    });

    return () => {
      disposed = true;
      unsubscribe();
    };
  }, []);

  const applyRuntimeActions = useCallback(async (commandText: string) => {
    const runtime = getRuntimeSnapshot();
    const [command, target] = commandText.trim().split(/\s+/, 2);

    if (!command) {
      return;
    }

    if (command === "maximize") {
      const targetWindow = runtime.windows.find(
        (window) => window.id === target || window.id.startsWith(target ?? "") || window.appId === target,
      );

      if (targetWindow && !targetWindow.isMaximized) {
        maximizeWindowById(targetWindow.id);
      }

      return;
    }

    if (command === "restore") {
      const targetWindow = runtime.windows.find(
        (window) => window.id === target || window.id.startsWith(target ?? "") || window.appId === target,
      );

      if (!targetWindow) {
        return;
      }

      if (targetWindow.isMinimized) {
        restoreWindowById(targetWindow.id);
        return;
      }

      if (targetWindow.isMaximized) {
        maximizeWindowById(targetWindow.id);
      }

      return;
    }
  }, []);

  const executeCommand = useCallback(
    async (rawCommand?: string) => {
      const command = (rawCommand ?? value).trim();

      if (!command) {
        return;
      }

      const result = await runTerminalCommand(command, availableApps, currentPath, {
        runtime: getRuntimeSnapshot(),
      });
      const nextEntries: TerminalEntry[] = [];

      for (const maybeLine of result.output) {
        if (typeof maybeLine !== "string") {
          continue;
        }

        const normalized = maybeLine.toLowerCase();
        const kind: TerminalEntry["kind"] = normalized.includes("not found") || normalized.includes("unknown") || normalized.includes("ambiguous")
          ? "error"
          : "output";

        nextEntries.push(createTerminalEntry(kind, maybeLine));
      }

      setHistory((current) => [
        ...(result.clear ? [createTerminalEntry("system", "Screen cleared")] : current),
        createTerminalEntry("command", `${PROMPT_USER}:${currentPath}$ ${command}`),
        ...nextEntries,
      ]);
      setValue("");
      const nextRecentCommands = pushCommandHistory(commandHistoryRef.current, command);
      commandHistoryRef.current = nextRecentCommands;
      skipNextRecentCommandsSyncRef.current = true;
      void saveRecentTerminalCommands(nextRecentCommands);
      setHistoryIndex(null);

      if (result.nextPath) {
        setCurrentPath(result.nextPath);
      }

      if (result.windowAction) {
        if (result.windowAction.type === "focus") {
          focusWindowById(result.windowAction.targetWindowId);
        }

        if (result.windowAction.type === "minimize") {
          minimizeWindowById(result.windowAction.targetWindowId);
        }

        if (result.windowAction.type === "close") {
          closeWindowById(result.windowAction.targetWindowId);
        }

        await applyRuntimeActions(`${result.windowAction.type} ${result.windowAction.targetWindowId}`);
      }

      if (result.processAction?.type === "terminate") {
        terminateProcessById(result.processAction.targetProcessId);
      }

      if (result.openAppId) {
        await openAppById(result.openAppId);
      }
    },
    [applyRuntimeActions, availableApps, currentPath, value],
  );

  useEffect(() => {
    const applyExternalRequest = (request: TerminalExternalRequestDetail | null) => {
      if (!request || request.targetWindowId !== windowId) {
        return;
      }

      setHistory((current) => [...current, createTerminalEntry("system", buildTerminalBridgeMessage(request))]);

      if (request.execute) {
        void executeCommand(request.command);
        return;
      }

      setValue(request.command);
      setHistoryIndex(null);
      inputRef.current?.focus();
    };

    const handleExternalRequest = (event: Event) => {
      applyExternalRequest((event as CustomEvent<TerminalExternalRequestDetail>).detail);
    };

    applyExternalRequest(readPendingTerminalExternalRequest(windowId));

    window.addEventListener(TERMINAL_EXTERNAL_REQUEST_EVENT, handleExternalRequest);

    return () => {
      window.removeEventListener(TERMINAL_EXTERNAL_REQUEST_EVENT, handleExternalRequest);
    };
  }, [executeCommand, windowId]);

  const recallHistory = (direction: -1 | 1) => {
    const commands = commandHistoryRef.current;

    if (commands.length === 0 || (historyIndex === null && direction === 1)) {
      return;
    }

    const next = historyIndex === null ? commands.length - 1 : Math.max(0, historyIndex + direction);
    const isPastNewest = next >= commands.length;

    setHistoryIndex(isPastNewest ? null : next);
    setValue(isPastNewest ? "" : (commands[next] ?? ""));
  };

  return (
    <div
      ref={historyContainerRef}
      className="h-full overflow-auto bg-[#1e1e1e] px-2 py-1.5 font-mono text-[12px] leading-[18px] text-[#e6e6e6]"
      onClick={() => {
        if (!window.getSelection()?.toString()) {
          inputRef.current?.focus();
        }
      }}
    >
      {history.map((entry) => (
        <p
          key={entry.id}
          className={cn("whitespace-pre-wrap break-words", entry.kind === "error" && "text-[#ff6b68]")}
        >
          {entry.kind === "command" ? <PromptLine text={entry.text} /> : entry.text}
        </p>
      ))}
      <div className="flex gap-2">
        <span className="shrink-0">
          <Prompt path={currentPath} />
        </span>
        <input
          ref={inputRef}
          aria-label="Terminal command"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setHistoryIndex(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              void executeCommand();
            } else if (event.key === "Tab") {
              event.preventDefault();
              setValue(commandSuggestions[0] ?? value);
            } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              recallHistory(event.key === "ArrowUp" ? -1 : 1);
            }
          }}
          className="min-w-0 flex-1 bg-transparent caret-[#c7c7c7] outline-none"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
        />
      </div>
    </div>
  );
}
