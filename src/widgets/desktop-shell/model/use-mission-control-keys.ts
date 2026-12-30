"use client";

import { useEffect } from "react";

type UseMissionControlKeysParams = {
  isOpen: boolean;
  onMove: (direction: -1 | 1) => void;
  onConfirm: () => void;
  onClose: () => void;
};

/** Arrow keys, Enter and Escape while Mission Control is open. */
export function useMissionControlKeys({ isOpen, onMove, onConfirm, onClose }: UseMissionControlKeysParams) {
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const actions: Record<string, () => void> = {
      ArrowLeft: () => onMove(-1),
      ArrowRight: () => onMove(1),
      Enter: onConfirm,
      Escape: onClose,
      " ": () => {},
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      const action = actions[event.key];

      if (action) {
        event.preventDefault();
        event.stopPropagation();
        action();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isOpen, onClose, onConfirm, onMove]);
}
