import { DIR_IDS, files, type FsError } from "@/processes/os/sdk";

export type NoteItem = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  isPinned: boolean;
  /** The file that holds the note. Missing until the first save. */
  fileId?: string;
  /** The file's version that this note was read from. */
  version?: number;
};

type NoteFrontmatter = {
  id: string;
  title: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  isPinned: boolean;
};

function createTimestamp() {
  return new Date().toISOString();
}

const fileNameFor = (title: string) =>
  `${title.replace(/[/\\:*?"<>|\u0000-\u001f]/g, "-").trim().slice(0, 100) || "Untitled note"}.md`;

function buildFrontmatter(note: Omit<NoteItem, "body">): string {
  return [
    "---",
    `id: ${note.id}`,
    `title: ${note.title.replace(/\n/g, " ")}`,
    `tags: ${JSON.stringify(note.tags)}`,
    `createdAt: ${note.createdAt}`,
    `updatedAt: ${note.updatedAt}`,
    `isPinned: ${note.isPinned ? "true" : "false"}`,
    "---",
  ].join("\n");
}

function parseTags(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown;

    if (!Array.isArray(parsed)) {
      return [] as string[];
    }

    return parsed.map((tag) => String(tag).trim()).filter(Boolean);
  } catch {
    return value
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
}

function parseNoteContent(file: { id: string; name: string; version: number }, content: string): NoteItem {
  const timestamp = createTimestamp();
  const match = content.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const frontmatterLines = match?.[1]?.split("\n") ?? [];
  const body = match?.[2] ?? content;
  const metadata: Partial<NoteFrontmatter> = {};

  frontmatterLines.forEach((line) => {
    const colonIndex = line.indexOf(":");

    if (colonIndex === -1) {
      return;
    }

    const key = line.slice(0, colonIndex).trim();
    const value = line.slice(colonIndex + 1).trim();

    switch (key) {
      case "id":
        metadata.id = value;
        break;
      case "title":
        metadata.title = value;
        break;
      case "tags":
        metadata.tags = parseTags(value);
        break;
      case "createdAt":
        metadata.createdAt = value;
        break;
      case "updatedAt":
        metadata.updatedAt = value;
        break;
      case "isPinned":
        metadata.isPinned = value === "true";
        break;
      default:
        break;
    }
  });

  return {
    id: metadata.id ?? file.id,
    title: metadata.title?.trim() || file.name.replace(/\.md$/, ""),
    body: body.replace(/^\n+/, ""),
    tags: metadata.tags ?? [],
    createdAt: metadata.createdAt ?? timestamp,
    updatedAt: metadata.updatedAt ?? metadata.createdAt ?? timestamp,
    isPinned: Boolean(metadata.isPinned),
    fileId: file.id,
    version: file.version,
  };
}

function serializeNote(note: NoteItem) {
  const metadata = buildFrontmatter({
    id: note.id,
    title: note.title.trim() || "Untitled note",
    tags: note.tags,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
    isPinned: note.isPinned,
  });

  return `${metadata}\n\n${note.body}`;
}

export function createNoteItem(index: number): NoteItem {
  const timestamp = createTimestamp();
  const id = crypto.randomUUID();
  const title = `Untitled note ${index + 1}`;

  return {
    id,
    title,
    body: "",
    tags: [],
    createdAt: timestamp,
    updatedAt: timestamp,
    isPinned: false,
  };
}

export async function readStoredNotes(): Promise<NoteItem[]> {
  const nodes = await files.list(DIR_IDS.documentsNotes);
  const notes: NoteItem[] = [];

  for (const node of nodes) {
    if (node.type === "file" && node.name.endsWith(".md")) {
      const { node: file, content } = await files.readText(node.id);

      notes.push(parseNoteContent(file, content));
    }
  }

  return notes.sort((left, right) =>
    left.isPinned !== right.isPinned
      ? Number(right.isPinned) - Number(left.isPinned)
      : right.updatedAt.localeCompare(left.updatedAt),
  );
}

/**
 * Writes one note to its file. When the file changed elsewhere in the meantime, the text
 * goes to a second file, so that neither version is lost.
 */
export async function saveNote(note: NoteItem, previousTitle?: string): Promise<NoteItem> {
  const create = async (title: string, id = note.id) => {
    const file = await files.createFile(
      DIR_IDS.documentsNotes,
      fileNameFor(title),
      serializeNote({ ...note, id, title }),
      "rename",
    );

    return { ...note, title, fileId: file.id, version: file.version };
  };

  if (!note.fileId) {
    return create(note.title);
  }

  try {
    let file = await files.write(note.fileId, serializeNote(note), { expectedVersion: note.version });

    // The file follows the title, unless someone gave it a name of their own.
    if (previousTitle !== undefined && previousTitle !== note.title && file.name === fileNameFor(previousTitle)) {
      file = (await files.rename(file.id, fileNameFor(note.title), "rename")) as typeof file;
    }

    return { ...note, version: file.version };
  } catch (error) {
    const { code } = error as FsError;

    if (code !== "conflict" && code !== "not-found") {
      throw error;
    }

    if (code === "not-found") {
      return create(note.title);
    }

    // The other version keeps the note's id; this one becomes a note of its own.
    const id = crypto.randomUUID();

    return { ...(await create(`${note.title} (conflict copy)`, id)), id };
  }
}

export async function trashNote(note: NoteItem) {
  if (note.fileId) {
    await files.trash(note.fileId);
  }
}

export function updateNoteTimestamp(note: NoteItem) {
  return {
    ...note,
    updatedAt: createTimestamp(),
  };
}

export function formatNoteDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function buildNoteExcerpt(body: string) {
  return body.trim().replace(/\s+/g, " ").slice(0, 120);
}

export function buildNoteChecklistProgress(body: string) {
  const checklistMatches = body.match(/^\s*- \[(?: |x|X)\].*$/gm) ?? [];

  if (checklistMatches.length === 0) {
    return null;
  }

  const completed = checklistMatches.filter((item) => /^\s*- \[(?:x|X)\]/.test(item)).length;

  return {
    total: checklistMatches.length,
    completed,
    remaining: checklistMatches.length - completed,
    percent: Math.round((completed / checklistMatches.length) * 100),
  };
}

export function duplicateNoteItem(note: NoteItem) {
  const timestamp = createTimestamp();
  const id = crypto.randomUUID();
  const title = `${note.title} copy`;

  return {
    ...note,
    id,
    title,
    createdAt: timestamp,
    updatedAt: timestamp,
    fileId: undefined,
    version: undefined,
  };
}

export function createPrefilledNote(input: {
  title: string;
  body: string;
  tags?: string[];
  pinned?: boolean;
}): NoteItem {
  const timestamp = createTimestamp();
  const id = crypto.randomUUID();
  const title = input.title.trim() || "Untitled note";

  return {
    id,
    title,
    body: input.body,
    tags: input.tags?.map((tag) => tag.trim()).filter(Boolean) ?? [],
    createdAt: timestamp,
    updatedAt: timestamp,
    isPinned: Boolean(input.pinned),
  };
}
