import { createElement, type ReactNode } from "react";
import { Search } from "lucide-react";

import { useOSStore } from "@/processes";
import { MacDocumentIcon, MacFolderIcon } from "@/shared/ui/mac";

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] content-start gap-x-1 gap-y-4";

function Tile({ label, onOpen, children }: { label: string; onOpen: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-w-0 select-none flex-col items-center gap-1 rounded-2xl p-1 transition-transform active:scale-90"
    >
      <span className="flex h-[60px] w-[60px] items-center justify-center">{children}</span>
      <span className="max-w-full truncate text-[12px] font-medium">{label}</span>
    </button>
  );
}

export function HomeScreen({ onSearch }: { onSearch: () => void }) {
  const apps = useOSStore((state) => state.apps);
  const desktopFiles = useOSStore((state) => state.fsChildMap["dir-desktop"]);
  const fsNodeMap = useOSStore((state) => state.fsNodeMap);
  const store = useOSStore.getState;
  const files = (desktopFiles ?? []).flatMap((id) => fsNodeMap[id] ?? []);

  return (
    <div className="h-full overflow-y-auto overscroll-contain px-3 pb-6 pt-3 text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.6)]">
      <button
        type="button"
        onClick={onSearch}
        className="mb-5 flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/15 text-[15px] backdrop-blur-xl"
      >
        <Search className="h-4 w-4" aria-hidden="true" />
        Search
      </button>
      <section aria-label="Apps" className={GRID}>
        {apps.map((app) => (
          <Tile key={app.id} label={app.name} onOpen={() => void store().activateApp(app.id)}>
            {createElement(app.icon, { className: "h-[60px] w-[60px]", "aria-hidden": true })}
          </Tile>
        ))}
      </section>
      {/* The desktop's own files, so nothing on it is out of reach on a phone. */}
      <section aria-label="Desktop files" className={`${GRID} mt-6 border-t border-white/20 pt-4`}>
        <Tile label="Downloads" onOpen={() => void store().openNode("dir-downloads")}>
          <MacFolderIcon className="h-[50px] w-[60px]" />
        </Tile>
        {files.map((node) => (
          <Tile key={node.id} label={node.name} onOpen={() => void store().openNode(node.id)}>
            {node.type === "directory" ? (
              <MacFolderIcon className="h-[50px] w-[60px]" />
            ) : (
              <MacDocumentIcon extension={node.extension} className="h-[56px] w-11" />
            )}
          </Tile>
        ))}
      </section>
    </div>
  );
}
