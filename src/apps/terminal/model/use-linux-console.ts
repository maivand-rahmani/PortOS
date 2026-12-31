/** Draws one of the system's Linux terminals into an element. */
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { useEffect, useRef, useState } from "react";

import { attachLinuxConsole, useIsActiveWindow, type LinuxConsole } from "@/processes/os/sdk";

export function useLinuxConsole(windowId: string, visible: boolean) {
  const screenRef = useRef<HTMLDivElement | null>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const consoleRef = useRef<LinuxConsole | null>(null);
  /** All of Linux's terminals are in use by other windows. */
  const [full, setFull] = useState(false);
  const isActive = useIsActiveWindow(windowId);

  useEffect(() => {
    const screen = screenRef.current!;
    const terminal = new Terminal({
      cursorBlink: true,
      fontSize: 12,
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
      theme: { background: "#1e1e1e", foreground: "#e6e6e6" },
    });
    const fit = new FitAddon();

    terminal.loadAddon(fit);
    terminal.open(screen);

    const console = attachLinuxConsole({
      onOutput: (bytes) => terminal.write(bytes),
      onReset: () => terminal.reset(),
    });
    const observer = new ResizeObserver(() => {
      // A hidden or minimized window has no size to fit.
      if (screen.clientWidth && screen.clientHeight) {
        fit.fit();
        console?.resize(terminal.rows, terminal.cols);
      }
    });

    terminal.onData((data) => console?.type(data));
    observer.observe(screen);
    terminalRef.current = terminal;
    consoleRef.current = console;
    setFull(!console);

    return () => {
      observer.disconnect();
      console?.release();
      terminal.dispose();
    };
  }, []);

  useEffect(() => {
    if (isActive && visible) {
      terminalRef.current?.focus();
    }
  }, [isActive, visible]);

  const type = (text: string) => consoleRef.current?.type(text);

  return { screenRef, full, type };
}
