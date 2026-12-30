import { LEGACY_FILE_PATHS, PERSISTED_FILE_PATHS } from "../../../../shared/lib/fs/fs-paths";
import { DIR_IDS } from "./defaults";
import { files } from "./index";
import { readJsonAtPath, writeJsonAtPath } from "./path-files";

const LEGACY_DATA_KEY = "portos-migration-v1";
const NOTES_MOVE_KEY = "notes-in-documents";

function readLocal<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);

    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function copyJsonIfMissing(source: string, target: string, fallback: unknown) {
  if (await files.resolve(target)) {
    return;
  }

  const value = (await readJsonAtPath<unknown>(source)) ?? fallback;

  if (value !== null) {
    await writeJsonAtPath(target, value);
  }
}

type LegacyNote = { title?: string; body?: string };

/** Data that very old versions kept in localStorage or in other folders. */
async function migrateLegacyData() {
  for (const note of readLocal<LegacyNote[]>("portos-notes-app") ?? []) {
    const name = `${(note.title ?? "Note").replace(/[/\\:*?"<>|]/g, "-").slice(0, 100)}.md`;

    await files.createFile(DIR_IDS.documentsNotes, name, note.body ?? "", "rename");
  }

  await copyJsonIfMissing(
    LEGACY_FILE_PATHS.calculatorTape,
    PERSISTED_FILE_PATHS.calculatorTape,
    readLocal("portos-calculator-tape"),
  );

  const wallpaperId = window.localStorage.getItem("portos-wallpaper");

  await copyJsonIfMissing(
    LEGACY_FILE_PATHS.wallpaperPreferences,
    PERSISTED_FILE_PATHS.settingsWallpaper,
    wallpaperId ? { wallpaperId } : null,
  );

  const favorites = readLocal<string[]>("portos-clock-favorites");

  await copyJsonIfMissing(
    LEGACY_FILE_PATHS.clockPreferences,
    PERSISTED_FILE_PATHS.clockPreferences,
    favorites ? { favorites, favoriteOrder: readLocal("portos-clock-favorite-order") ?? [] } : null,
  );
}

/** Notes used to live under /System. They are the user's documents, so they moved. */
async function moveNotesToDocuments() {
  const old = await files.resolve("/System/user/notes");

  if (!old) {
    return;
  }

  for (const node of await files.list(old.id)) {
    await files.move(node.id, DIR_IDS.documentsNotes, { onConflict: "rename" });
  }

  await files.remove(old.id);
}

export async function runMigrations() {
  if ((await files.getMeta(LEGACY_DATA_KEY)) !== true) {
    await migrateLegacyData();
    await files.setMeta(LEGACY_DATA_KEY, true);
  }

  if ((await files.getMeta(NOTES_MOVE_KEY)) !== true) {
    await moveNotesToDocuments();
    await files.setMeta(NOTES_MOVE_KEY, true);
  }
}
