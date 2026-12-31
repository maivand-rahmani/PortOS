"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ClipboardPaste, FileVideo } from "lucide-react";

import { Button, IconButton, Toolbar, ToolbarTitle } from "../host";

import { parseRoomId } from "../model/invite";
import { readSession, type RememberedRoom } from "../model/session";
import { mediaForFile } from "../model/local-files";
import { mediaLabel, parseMedia, whyNot, type Media } from "../model/media";
import CouchIcon from "../icon";
import { Thumbnail } from "./thumbnail";
import { BUTTON, FIELD, ICON_BUTTON } from "./styles";

type StartScreenProps = {
  busy: boolean;
  error: string | null;
  onCreate: (media: Media, name: string) => void;
  onJoin: (invite: string, name: string) => void;
};

export function StartScreen({ busy, error, onCreate, onJoin }: StartScreenProps) {
  const [link, setLink] = useState("");
  const [name, setName] = useState("");
  const [rooms, setRooms] = useState<RememberedRoom[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const isInvite = parseRoomId(link) !== null;

  // Read again after a failed join: a room that has ended leaves the list.
  useEffect(() => {
    void readSession().then((session) => {
      setName((typed) => typed || session.name);
      setRooms(session.rooms.filter((room) => room.media).slice(0, 4));
    });
  }, [error]);

  const submit = (event: FormEvent) => {
    event.preventDefault();

    const media = parseMedia(link);

    setProblem(isInvite || media ? null : whyNot(link));

    if (isInvite) {
      onJoin(link, name.trim());
    } else if (media) {
      onCreate(media, name.trim());
    }
  };

  const paste = () => {
    void navigator.clipboard
      .readText()
      .then((text) => setLink(text.trim()))
      .catch(() => {});
  };

  return (
    <>
      <Toolbar inset>
        <ToolbarTitle title="Couch" />
      </Toolbar>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <form onSubmit={submit} className="mx-auto flex w-full max-w-sm flex-col items-center gap-3 px-5 py-6">
          <CouchIcon className="h-20 w-20" aria-hidden="true" />
          <h2 className="text-center text-[22px] font-semibold">Movie night, wherever you are</h2>
          <p className="text-center text-mac-secondary">
            Paste a link from YouTube, Vimeo or Twitch, or to a video file, and invite your friends. You see the same second, and if someone’s video stalls,
            everyone waits.
          </p>
          <div className="flex w-full items-center gap-1">
            <input
              className={FIELD}
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="Video link, invite or code"
              aria-label="Video link, invite or room code"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="go"
            />
            <IconButton type="button" label="Paste" className={ICON_BUTTON} onClick={paste}>
              <ClipboardPaste className="h-4 w-4" />
            </IconButton>
          </div>
          <input
            className={FIELD}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            aria-label="Your name"
            maxLength={24}
            autoComplete="nickname"
          />
          <Button type="submit" variant="primary" className={`w-full ${BUTTON}`} disabled={busy || !link.trim()}>
            {busy ? "Connecting…" : isInvite ? "Join Room" : "Create Room"}
          </Button>
          <label className="flex min-h-8 cursor-pointer items-center gap-1.5 text-accent focus-within:outline-2 focus-within:outline-accent pointer-coarse:min-h-11">
            <FileVideo className="h-4 w-4" aria-hidden="true" />
            Watch a file you each have
            <input
              type="file"
              accept="video/*,audio/*"
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0];

                if (file) {
                  onCreate(mediaForFile(file), name.trim());
                }
              }}
            />
          </label>
          {(problem ?? error) ? (
            <p role="alert" className="text-center text-status-error">
              {problem ?? error}
            </p>
          ) : null}
        </form>
        {rooms.length ? (
          <section className="mx-auto w-full max-w-sm px-5 pb-6">
            <h3 className="mb-2 text-[11px] font-semibold text-mac-secondary">Your rooms</h3>
            <ul className="grid grid-cols-2 gap-2">
              {rooms.map((room) => (
                <li key={room.roomId}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onJoin(room.roomId, name.trim())}
                    className="w-full overflow-hidden rounded-xl bg-mac-fill text-left focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <Thumbnail media={room.media!} className="aspect-video w-full" />
                    <span className="block truncate px-2 py-1.5 text-[12px]">
                      {room.media!.kind === "youtube" ? `Room ${room.roomId.toUpperCase()}` : mediaLabel(room.media!)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}
