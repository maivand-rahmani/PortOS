"use client";

import type { AppComponentProps } from "@/entities/app";

import { useWatchRoom } from "../model/use-watch-room";
import { RoomScreen } from "./room-screen";
import { StartScreen } from "./start-screen";

export function WatchTogetherApp({ windowId }: AppComponentProps) {
  const watch = useWatchRoom(windowId);

  if (watch.client && watch.room) {
    return (
      <RoomScreen
        key={watch.client.member.roomId}
        client={watch.client}
        room={watch.room}
        connected={watch.connected}
        isHost={watch.isHost}
        onLeave={watch.leave}
      />
    );
  }

  return <StartScreen busy={watch.busy} error={watch.error} onCreate={watch.create} onJoin={watch.join} />;
}
