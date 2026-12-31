import { Switch, cn } from "../host";

import type { RoomSnapshot, ViewerSnapshot } from "../model/protocol";

function describe(viewer: ViewerSnapshot): { text: string; tone: string } {
  if (!viewer.online) {
    return { text: "Disconnected", tone: "bg-mac-fill" };
  }

  if (viewer.away) {
    return { text: "Away", tone: "bg-mac-fill" };
  }

  if (viewer.video === "blocked") {
    return { text: "Can’t play this video", tone: "bg-status-error" };
  }

  if (!viewer.ready) {
    return { text: "Not watching yet", tone: "bg-mac-fill" };
  }

  if (viewer.video === "buffering") {
    const text = viewer.skipped ? "Buffering, not waiting" : viewer.synced ? "Buffering" : "Catching up";

    return { text, tone: "bg-status-wait" };
  }

  return { text: "Watching", tone: "bg-status-ok" };
}

type PeopleListProps = { room: RoomSnapshot; me: string; isHost: boolean; onShare: (on: boolean) => void };

export function PeopleList({ room, me, isHost, onShare }: PeopleListProps) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
      {isHost ? (
        <div className="mb-2 flex min-h-11 items-center justify-between gap-3 rounded-lg bg-mac-fill px-3 py-2">
          <span>Everyone can control</span>
          <Switch label="Everyone can control playback" checked={room.sharedControl} onChange={onShare} />
        </div>
      ) : null}
      <ul aria-label="People">
        {room.viewers.map((viewer) => {
          const state = describe(viewer);

          return (
            <li key={viewer.id} className="flex items-center gap-2 px-1 py-1.5">
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mac-fill font-semibold">
                {viewer.name.slice(0, 1).toUpperCase()}
                <span aria-hidden="true" className={cn("absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full", state.tone)} />
              </span>
              <span className="min-w-0">
                <span className="block truncate">
                  {viewer.name}
                  {viewer.id === me ? " (you)" : ""}
                  {viewer.isHost ? " · host" : ""}
                </span>
                <span className="block text-[11px] text-mac-secondary">{state.text}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
