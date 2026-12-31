"use client";

import { useEffect, useRef, useState } from "react";
import { LogOut, Share } from "lucide-react";

import { Button, IconButton, Toolbar, ToolbarTitle, cn, useBackHandler, useImmersive } from "../host";

import { inviteLink } from "../model/invite";
import type { HostCommand, RoomSnapshot } from "../model/protocol";
import type { RoomClient } from "../model/room-client";
import { shareInvite } from "../model/share";
import { positionAt } from "../model/sync";
import { usePlayer } from "../model/use-player";
import { useShortcuts } from "../model/use-shortcuts";
import { useTheater } from "../model/use-theater";
import { useWakeLock } from "../model/use-wake-lock";
import { JoinCard } from "./join-card";
import { RoomStatus } from "./room-status";
import { SidePanel } from "./side-panel";
import { TheaterControl } from "./theater-control";
import { BUTTON, ICON_BUTTON } from "./styles";
import { TransportBar } from "./transport-bar";

type RoomScreenProps = {
  windowId: string;
  client: RoomClient;
  room: RoomSnapshot;
  connected: boolean;
  isHost: boolean;
  onLeave: () => void;
};

export function RoomScreen({ windowId, client, room, connected, isHost, onLeave }: RoomScreenProps) {
  const canControl = isHost || room.sharedControl;
  const { mount, ...player } = usePlayer(client, room, isHost, canControl);
  const stage = useRef<HTMLDivElement>(null);
  const theater = useTheater(stage);
  const [invited, setInvited] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const me = client.member.viewerId;

  useWakeLock();

  // Only the video. Someone who still has to join, or pick a file, gets the normal screen for that.
  const watching = theater.on && player.ready && !player.needsFile && !player.blocked;

  useImmersive(windowId, watching);
  useBackHandler(windowId, watching, theater.toggle);

  // A complaint about the last tap clears itself.
  useEffect(() => {
    const timer = window.setTimeout(() => setFailed(null), 5000);

    return () => window.clearTimeout(timer);
  }, [failed]);

  const run = (action: Promise<void>) => {
    setFailed(null);
    void action.catch((error: Error) => setFailed(error.message));
  };
  const command = (next: HostCommand) => run(client.control(next));

  const seek = (position: number) =>
    command({ type: "seek", position: Math.min(Math.max(0, position), player.progress.duration || position) });
  const jump = (by: number) => seek(positionAt(room.clock, client.serverNow()) + by);
  const togglePlay = () => {
    const playing = room.intent === "play";

    if (!playing) {
      player.prime();
    }

    command({ type: playing ? "pause" : "play" });
  };

  useShortcuts(windowId, {
    toggle: canControl ? togglePlay : undefined,
    back: canControl ? () => jump(-10) : undefined,
    forward: canControl ? () => jump(10) : undefined,
    mute: player.toggleMute,
    theater: theater.toggle,
  });

  const invite = async () => {
    const result = await shareInvite(room.id);

    if (result === "copied") {
      setInvited("Copied");
      window.setTimeout(() => setInvited(null), 2000);
    } else if (result === "show") {
      setLink(inviteLink(window.location.origin, room.id));
    }
  };

  return (
    <>
      {watching ? null : (
        <Toolbar inset>
          <ToolbarTitle title={player.title || "Couch"} subtitle={`Room ${room.id.toUpperCase()}`} />
          <Button variant="primary" className={BUTTON} onClick={() => void invite()}>
            <Share className="h-3.5 w-3.5" aria-hidden="true" />
            {invited ?? "Invite"}
          </Button>
          <IconButton label="Leave room" className={ICON_BUTTON} onClick={onLeave}>
            <LogOut className="h-4 w-4" />
          </IconButton>
        </Toolbar>
      )}
      {link && !watching ? (
        <input
          readOnly
          value={link}
          aria-label="Invite link"
          onFocus={(event) => event.target.select()}
          className="mx-3 mb-2 h-8 shrink-0 rounded-md bg-mac-fill px-2 text-[12px] pointer-coarse:text-base"
        />
      ) : null}
      <div className="flex min-h-0 flex-1 flex-col @2xl:flex-row">
        <div
          ref={stage}
          className={cn(
            "flex min-w-0 flex-col bg-mac-content",
            watching ? "relative min-h-0 flex-1" : "shrink-0 @2xl:min-h-0 @2xl:flex-1 @2xl:shrink",
          )}
        >
          <div
            className={cn(
              "relative bg-black",
              watching ? "min-h-0 flex-1" : "aspect-video max-h-[45vh] w-full @2xl:aspect-auto @2xl:max-h-none @2xl:min-h-0 @2xl:flex-1",
            )}
          >
            <div ref={mount} className="absolute inset-0 [&_iframe]:block [&_iframe]:h-full [&_iframe]:w-full" />
          </div>
          {watching ? (
            <TheaterControl
              room={room}
              me={me}
              connected={connected}
              canControl={canControl}
              player={player}
              failed={failed}
              onToggle={togglePlay}
              onSkip={() => command({ type: "skip" })}
              onExit={theater.toggle}
            />
          ) : (
            <>
              <RoomStatus
                room={room}
                me={me}
                connected={connected}
                canControl={canControl}
                player={player}
                failed={failed}
                onCommand={command}
              />
              {player.needsFile || (!player.ready && !player.blocked) ? (
                <JoinCard
                  room={room}
                  me={me}
                  player={player}
                  onName={(name) => run(client.rename(name))}
                />
              ) : (
                <TransportBar
                  room={room}
                  canControl={canControl}
                  player={player}
                  theater={theater}
                  onToggle={togglePlay}
                  onJump={jump}
                  onSeek={seek}
                  onNext={() => command({ type: "next" })}
                />
              )}
            </>
          )}
        </div>
        {watching ? null : (
          <SidePanel room={room} client={client} me={me} isHost={isHost} canControl={canControl} run={run} />
        )}
      </div>
    </>
  );
}
