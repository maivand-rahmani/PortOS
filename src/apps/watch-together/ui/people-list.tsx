import { cn } from "@/shared/lib";

import type { RoomSnapshot, ViewerSnapshot } from "../model/protocol";

function describe(viewer: ViewerSnapshot): { text: string; tone: string } {
  if (!viewer.online) {
    return { text: "Disconnected", tone: "bg-mac-fill" };
  }

  if (viewer.video === "blocked") {
    return { text: "Can’t play this video", tone: "bg-status-error" };
  }

  if (!viewer.ready) {
    return { text: "Not ready yet", tone: "bg-mac-fill" };
  }

  if (viewer.video === "buffering") {
    const text = viewer.skipped ? "Buffering, not waiting" : viewer.synced ? "Buffering" : "Catching up";

    return { text, tone: "bg-status-wait" };
  }

  return { text: "Ready", tone: "bg-status-ok" };
}

export function PeopleList({ room, me }: { room: RoomSnapshot; me: string }) {
  return (
    <aside className="w-44 shrink-0 overflow-y-auto border-l border-mac-separator bg-mac-sidebar px-2 py-2">
      <h3 className="px-1 pb-1 text-[11px] font-semibold text-mac-secondary">Watching</h3>
      <ul>
        {room.viewers.map((viewer) => {
          const state = describe(viewer);

          return (
            <li key={viewer.id} className="flex items-center gap-2 rounded-md px-1 py-1">
              <span aria-hidden="true" className={cn("h-2 w-2 shrink-0 rounded-full", state.tone)} />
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
    </aside>
  );
}
