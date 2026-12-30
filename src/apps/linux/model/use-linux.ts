/** One Linux machine for one window, with a real terminal and the PortOS files mounted. */
import { useCallback, useEffect, useRef, useState } from "react";

import { useIsActiveWindow } from "@/processes/os/sdk/windows";

import { startSession, type LinuxSession, type LinuxStatus } from "./session";

export function useLinux(windowId: string) {
  const screenRef = useRef<HTMLDivElement | null>(null);
  const sessionRef = useRef<LinuxSession | null>(null);
  const [status, setStatus] = useState<LinuxStatus>("starting");
  const [issues, setIssues] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const isActive = useIsActiveWindow(windowId);

  useEffect(() => {
    const session = startSession(screenRef.current!, { onStatus: setStatus, onIssues: setIssues });

    sessionRef.current = session;

    return () => session.stop();
  }, [attempt]);

  useEffect(() => {
    if (isActive) {
      sessionRef.current?.focus();
    }
  }, [isActive, status]);

  const restart = useCallback(() => {
    setStatus("starting");
    setIssues([]);
    setAttempt((count) => count + 1);
  }, []);

  const syncNow = useCallback(() => void sessionRef.current?.syncNow(), []);

  return { screenRef, status, issues, restart, syncNow };
}
