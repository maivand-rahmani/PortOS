/** The files this viewer picked from their own device. They never leave it. */
import type { Media } from "./media";

const picked = new Map<string, File>();

export function mediaForFile(file: File): Media {
  const media: Media = { kind: "local", id: String(file.size), title: file.name.slice(0, 120) };

  picked.set(media.id, file);

  return media;
}

/** This viewer's copy of a room's local file. */
export const localFile = (media: Media) => picked.get(media.id) ?? null;

/** Remembers the copy picked for a room's file, even when its size differs (another encode). */
export const keepCopy = (media: Media, file: File) => void picked.set(media.id, file);
