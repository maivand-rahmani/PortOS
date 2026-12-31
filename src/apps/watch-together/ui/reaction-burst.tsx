"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import type { ChatMessage } from "../model/protocol";

const SHOWN_MS = 3000;

/** Reactions pop up in the status line, never over the video: YouTube's player stays uncovered. */
export function ReactionBurst({ messages }: { messages: ChatMessage[] }) {
  const [shown, setShown] = useState<ChatMessage[]>([]);
  const still = useReducedMotion();
  // Only what arrives from now on: joining shouldn't replay the evening.
  const seen = useRef(messages.at(-1)?.id ?? 0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const fresh = messages.filter((message) => message.id > seen.current && message.kind === "reaction");

    seen.current = messages.at(-1)?.id ?? seen.current;

    if (fresh.length) {
      setShown((value) => [...value, ...fresh].slice(-6));
      timers.current.push(
        window.setTimeout(
          () => setShown((value) => value.filter((message) => !fresh.some((entry) => entry.id === message.id))),
          SHOWN_MS,
        ),
      );
    }
  }, [messages]);

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  return (
    <div aria-live="polite" className="flex max-w-[60%] shrink-0 justify-end gap-1.5 overflow-hidden">
        <AnimatePresence>
          {shown.map((message) => (
            <motion.span
              key={message.id}
              initial={still ? false : { opacity: 0, y: 14, scale: 0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-1 rounded-full bg-mac-control px-2 py-1 text-[12px] shadow-control"
            >
              <span className="text-[18px] leading-none">{message.text}</span>
              {message.name}
            </motion.span>
          ))}
        </AnimatePresence>
    </div>
  );
}
