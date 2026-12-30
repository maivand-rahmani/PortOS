"use client";

import { useEffect, useState, type FormEvent } from "react";

import { Button, Toolbar, ToolbarTitle } from "@/shared/ui/mac";

import { parseRoomId } from "../model/invite";
import { readSession } from "../model/session";

type StartScreenProps = {
  busy: boolean;
  error: string | null;
  onCreate: (link: string, name: string) => void;
  onJoin: (invite: string, name: string) => void;
};

const FIELD =
  "h-8 w-full rounded-full bg-mac-control px-3 text-[13px] text-mac-label shadow-control outline-none placeholder:text-mac-tertiary focus:ring-3 focus:ring-accent/40";

export function StartScreen({ busy, error, onCreate, onJoin }: StartScreenProps) {
  const [link, setLink] = useState("");
  const [name, setName] = useState("");
  const isInvite = parseRoomId(link) !== null;

  useEffect(() => {
    void readSession().then((session) => setName((typed) => typed || session.name));
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (isInvite) {
      onJoin(link, name.trim());
    } else {
      onCreate(link, name.trim());
    }
  };

  return (
    <div className="flex h-full flex-col bg-mac-content text-mac-label">
      <Toolbar inset>
        <ToolbarTitle title="Watch Together" />
      </Toolbar>
      <form onSubmit={submit} className="m-auto flex w-full max-w-sm flex-col items-center gap-3 px-6 pb-10">
        <h2 className="text-[20px] font-semibold">Watch a video in sync</h2>
        <p className="text-center text-mac-secondary">
          Paste a YouTube link to start a room, then send friends the invite. If someone’s video stalls, everyone waits.
        </p>
        <input
          className={FIELD}
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder="YouTube link or invite link"
          aria-label="YouTube link or invite link"
          autoComplete="off"
          spellCheck={false}
        />
        <input
          className={FIELD}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Your name (optional)"
          aria-label="Your name"
          maxLength={24}
          autoComplete="nickname"
        />
        <Button type="submit" variant="primary" disabled={busy || !link.trim()}>
          {busy ? "Connecting…" : isInvite ? "Join Room" : "Create Room"}
        </Button>
        {error ? (
          <p role="alert" className="text-center text-status-error">
            {error}
          </p>
        ) : null}
      </form>
    </div>
  );
}
