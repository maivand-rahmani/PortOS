"use client";

import { useState } from "react";

import { Segmented } from "../host";

import type { RoomSnapshot } from "../model/protocol";
import type { RoomClient } from "../model/room-client";
import { ChatPanel } from "./chat-panel";
import { PeopleList } from "./people-list";
import { QueuePanel } from "./queue-panel";

type SidePanelProps = {
  room: RoomSnapshot;
  client: RoomClient;
  me: string;
  isHost: boolean;
  canControl: boolean;
  run: (action: Promise<void>) => void;
};

type Tab = "chat" | "queue" | "people";

/** Beside the video in a wide window, under it on a phone. */
export function SidePanel({ room, client, me, isHost, canControl, run }: SidePanelProps) {
  const [tab, setTab] = useState<Tab>("chat");
  const said = room.messages.filter((message) => message.kind === "text" && message.viewerId !== me);
  const [read, setRead] = useState(said.at(-1)?.id ?? 0);
  const unread = tab === "chat" ? 0 : said.filter((message) => message.id > read).length;
  const here = room.viewers.filter((viewer) => viewer.online).length;

  const open = (next: Tab) => {
    setRead(said.at(-1)?.id ?? 0);
    setTab(next);
  };

  return (
    <aside className="flex min-h-0 flex-1 flex-col border-t border-mac-separator bg-mac-sidebar @2xl:w-72 @2xl:flex-none @2xl:border-l @2xl:border-t-0">
      <div className="flex shrink-0 justify-center px-2 py-2">
        <Segmented<Tab>
          label="Room panel"
          value={tab}
          onChange={open}
          options={[
            { value: "chat", label: unread ? `Chat (${unread})` : "Chat" },
            { value: "queue", label: room.queue.length ? `Up Next (${room.queue.length})` : "Up Next" },
            { value: "people", label: `People (${here})` },
          ]}
        />
      </div>
      {tab === "chat" ? (
        <ChatPanel messages={room.messages} me={me} onSay={(kind, text) => run(client.say(kind, text))} />
      ) : tab === "queue" ? (
        <QueuePanel
          queue={room.queue}
          canControl={canControl}
          myName={room.viewers.find((viewer) => viewer.id === me)?.name ?? ""}
          onAdd={(add) => run(client.queue({ add }))}
          onRemove={(remove) => run(client.queue({ remove }))}
          onPlay={(itemId) => run(client.control({ type: "next", itemId }))}
        />
      ) : (
        <PeopleList room={room} me={me} isHost={isHost} onShare={(on) => run(client.control({ type: "share", on }))} />
      )}
    </aside>
  );
}
