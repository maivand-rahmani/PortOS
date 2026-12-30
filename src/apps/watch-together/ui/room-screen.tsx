"use client";

import { useState } from "react";

import { Button, Toolbar, ToolbarTitle } from "@/shared/ui/mac";

import { inviteLink } from "../model/invite";
import type { HostCommand, RoomSnapshot } from "../model/protocol";
import type { RoomClient } from "../model/room-client";
import { usePlayer } from "../model/use-player";
import { PeopleList } from "./people-list";
import { RoomStatus } from "./room-status";
import { TransportBar } from "./transport-bar";

type RoomScreenProps = {
  client: RoomClient;
  room: RoomSnapshot;
  connected: boolean;
  isHost: boolean;
  onLeave: () => void;
};

export function RoomScreen({ client, room, connected, isHost, onLeave }: RoomScreenProps) {
  const { mount, ...player } = usePlayer(client, room, isHost);
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const me = client.member.viewerId;

  const command = (next: HostCommand) => {
    setFailed(null);
    void client.control(next).catch((error: Error) => setFailed(error.message));
  };

  const copyInvite = async () => {
    const invite = inviteLink(window.location.origin, room.id);

    try {
      await navigator.clipboard.writeText(invite);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard access: show the link to copy by hand.
      setLink(invite);
    }
  };

  return (
    <div className="flex h-full flex-col bg-mac-content text-mac-label">
      <Toolbar inset>
        <ToolbarTitle title="Watch Together" subtitle={isHost ? "You’re hosting" : "You’re a guest"} />
        <Button onClick={() => void copyInvite()}>{copied ? "Copied" : "Copy Invite Link"}</Button>
        <Button onClick={onLeave}>Leave</Button>
      </Toolbar>
      {link ? (
        <input
          readOnly
          value={link}
          aria-label="Invite link"
          onFocus={(event) => event.target.select()}
          className="mx-3 mb-2 h-7 rounded-md bg-mac-fill px-2 text-[12px]"
        />
      ) : null}
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <RoomStatus
            room={room}
            me={me}
            connected={connected}
            isHost={isHost}
            player={player}
            failed={failed}
            onCommand={command}
          />
          <div ref={mount} className="min-h-0 flex-1 bg-black [&_iframe]:block [&_iframe]:h-full [&_iframe]:w-full" />
          <TransportBar room={room} client={client} isHost={isHost} player={player} onCommand={command} />
        </div>
        <PeopleList room={room} me={me} />
      </div>
    </div>
  );
}
