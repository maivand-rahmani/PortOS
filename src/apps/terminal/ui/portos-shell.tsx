"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";

import type { AppComponentProps } from "@/entities/app";
import { useDevice, useIsActiveWindow } from "@/processes/os/sdk";
import { cn } from "@/shared/lib/cn/cn";

import { useTerminal } from "../model/use-terminal";
import { TerminalKeys } from "./terminal-keys";
import { PromptLine } from "./terminal-prompt";

export function PortOsShell({ windowId }: AppComponentProps) {
  const terminal = useTerminal(windowId);
  const isActive = useIsActiveWindow(windowId);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { isTouch } = useDevice();
  const keys = [
    { label: "tab", name: "Complete", press: () => void terminal.complete() },
    { label: "↑", name: "Previous command", press: () => terminal.recall(-1) },
    { label: "↓", name: "Next command", press: () => terminal.recall(1) },
    { label: "^C", name: "Control C", press: terminal.interrupt },
    { label: "^D", name: "Control D", press: terminal.endOfInput },
    { label: "clear", name: "Clear", press: terminal.clear },
  ];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [terminal.entries]);

  useEffect(() => {
    if (isActive) {
      inputRef.current?.focus();
    }
  }, [isActive]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const control = event.ctrlKey && !event.metaKey && !event.altKey;
    // With text selected, Ctrl+C copies, as everywhere else.
    const hasSelection =
      event.currentTarget.selectionStart !== event.currentTarget.selectionEnd || window.getSelection()?.toString();

    if (event.key === "Enter") {
      terminal.submit();
    } else if (control && event.key === "c" && !hasSelection) {
      terminal.interrupt();
    } else if (control && event.key === "d" && terminal.running) {
      terminal.endOfInput();
    } else if (control && event.key === "l") {
      terminal.clear();
    } else if (event.key === "Tab" && !event.shiftKey) {
      void terminal.complete();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      terminal.recall(event.key === "ArrowUp" ? -1 : 1);
    } else {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className="flex h-full flex-col">
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 overflow-auto bg-[#1e1e1e] px-2 py-1.5 font-mono text-[12px] leading-[18px] text-[#e6e6e6]"
      onClick={() => {
        if (!window.getSelection()?.toString()) {
          inputRef.current?.focus();
        }
      }}
    >
      {terminal.entries.map((entry) => (
        <div
          key={entry.id}
          className={cn("whitespace-pre-wrap break-words", entry.kind === "error" && "text-[#ff6b68]")}
        >
          {entry.kind === "command" ? <PromptLine text={entry.text} /> : entry.text.replace(/\n$/, "")}
        </div>
      ))}
      <div className="flex gap-2">
        {terminal.prompt ? (
          <span className="shrink-0 whitespace-pre">
            <PromptLine text={terminal.prompt.trimEnd()} />
          </span>
        ) : null}
        <input
          ref={inputRef}
          aria-label="Terminal command"
          value={terminal.value}
          onChange={(event) => terminal.setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          className="min-w-0 flex-1 bg-transparent caret-[#c7c7c7] outline-none"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
        />
      </div>
    </div>
    {isTouch ? <TerminalKeys keys={keys} /> : null}
    </div>
  );
}
