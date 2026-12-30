import type { DirectoryNode } from "../../../../entities/file-system";

export const DIR_IDS = {
  desktop: "dir-desktop",
  documents: "dir-documents",
  documentsNotes: "dir-documents-notes",
  downloads: "dir-downloads",
  templates: "dir-templates",
  trash: "dir-trash",
  system: "dir-system",
  systemApps: "dir-system-apps",
  systemUser: "dir-system-user",
  systemShared: "dir-system-shared",
} as const;

// Parents come before their children. [id, name, parent id]
const DEFAULT_DIRECTORIES: ReadonlyArray<readonly [string, string, string | null]> = [
  [DIR_IDS.desktop, "Desktop", null],
  [DIR_IDS.documents, "Documents", null],
  [DIR_IDS.documentsNotes, "Notes", DIR_IDS.documents],
  [DIR_IDS.downloads, "Downloads", null],
  [DIR_IDS.templates, "Templates", null],
  [DIR_IDS.trash, "Trash", null],
  [DIR_IDS.system, "System", null],
  [DIR_IDS.systemApps, "apps", DIR_IDS.system],
  [DIR_IDS.systemUser, "user", DIR_IDS.system],
  [DIR_IDS.systemShared, "shared", DIR_IDS.system],
];

/** Folders the system depends on. They can't be renamed, moved or deleted. */
export const PROTECTED_IDS: ReadonlySet<string> = new Set(DEFAULT_DIRECTORIES.map(([id]) => id));

export function buildDefaultDirectories(now: string): DirectoryNode[] {
  return DEFAULT_DIRECTORIES.map(([id, name, parentId]) => ({
    id,
    name,
    type: "directory",
    parentId,
    createdAt: now,
    updatedAt: now,
    isHidden: id.startsWith("dir-system"),
  }));
}
