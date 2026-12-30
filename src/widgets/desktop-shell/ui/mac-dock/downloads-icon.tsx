import type { SVGProps } from "react";

import { MacFolderIcon } from "@/shared/ui/mac";

/** Folder tile for the Downloads shortcut at the end of the Dock. */
export function DownloadsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" {...props}>
      <MacFolderIcon x="2" y="7" width="60" height="50" />
      <path d="M32 27v13m-6-6 6 6 6-6" fill="none" stroke="#1f6fb0" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
