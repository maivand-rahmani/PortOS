"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp } from "lucide-react";

import { cn } from "../host";

import { MAX_MESSAGE_LENGTH, REACTIONS, type ChatMessage } from "../model/protocol";
import { FIELD } from "./styles";

type ChatPanelProps = {
  messages: ChatMessage[];
  me: string;
  onSay: (kind: "text" | "reaction", text: string) => void;
};

export function ChatPanel({ messages, me, onSay }: ChatPanelProps) {
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const lines = messages.filter((message) => message.kind !== "reaction");
  const newest = lines.at(-1)?.id;

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [newest]);

  const send = (event: FormEvent) => {
    event.preventDefault();

    const text = draft.trim();

    if (text) {
      onSay("text", text);
      setDraft("");
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ol ref={list} aria-label="Chat" className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain px-3 pb-2">
        {lines.length ? null : <li className="py-4 text-center text-mac-tertiary">Say hi to the room.</li>}
        {lines.map((message) =>
          message.kind === "notice" ? (
            <li key={message.id} className="text-center text-[11px] text-mac-tertiary">
              {message.name} {message.text}
            </li>
          ) : (
            <li key={message.id} className={cn("flex flex-col", message.viewerId === me ? "items-end" : "items-start")}>
              {message.viewerId === me ? null : <span className="px-1 text-[11px] text-mac-secondary">{message.name}</span>}
              <span
                className={cn(
                  "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-1.5 select-text",
                  message.viewerId === me ? "bg-accent text-white" : "bg-mac-fill",
                )}
              >
                {message.text}
              </span>
            </li>
          ),
        )}
      </ol>
      <div className="flex shrink-0 justify-between px-3">
        {REACTIONS.map((reaction) => (
          <button
            key={reaction}
            type="button"
            aria-label={`React ${reaction}`}
            onClick={() => onSay("reaction", reaction)}
            className="h-8 min-w-8 rounded-full text-[18px] hover:bg-mac-fill active:scale-90 focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:h-11 pointer-coarse:min-w-11 pointer-coarse:text-[22px]"
          >
            {reaction}
          </button>
        ))}
      </div>
      <form onSubmit={send} className="flex shrink-0 gap-2 p-2">
        <input
          className={FIELD}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Message"
          aria-label="Message"
          maxLength={MAX_MESSAGE_LENGTH}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!draft.trim()}
          // Keeps the keyboard open on a phone: the input doesn't lose focus.
          onPointerDown={(event) => event.preventDefault()}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-white disabled:opacity-40 pointer-coarse:h-11 pointer-coarse:w-11"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
