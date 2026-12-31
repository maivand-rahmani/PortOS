"use client";

import { type AppComponentProps } from "../host";

import { useWatchRoom } from "../model/use-watch-room";
import { RoomScreen } from "./room-screen";
import { StartScreen } from "./start-screen";

export function WatchTogetherApp({ windowId }: AppComponentProps) {
  const watch = useWatchRoom(windowId);

  return (
    // The layout follows the window's width, so a phone and a narrow window look alike.
    <div className="@container flex h-full flex-col bg-mac-content text-mac-label">
      {watch.client && watch.room ? (
        <RoomScreen
          key={watch.client.member.roomId}
          windowId={windowId}
          client={watch.client}
          room={watch.room}
          connected={watch.connected}
          isHost={watch.isHost}
          onLeave={watch.leave}
        />
      ) : (
        <StartScreen busy={watch.busy} error={watch.error} onCreate={watch.create} onJoin={watch.join} />
      )}
    </div>
  );
}
