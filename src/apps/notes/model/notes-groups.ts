import type { NoteItem } from "./notes-storage";

export type NoteGroup = { title: string; notes: NoteItem[] };

const DAY_MS = 24 * 60 * 60 * 1000;

function groupTitle(note: NoteItem, startOfToday: number) {
  if (note.isPinned) {
    return "Pinned";
  }

  const updated = new Date(note.updatedAt).getTime();

  if (updated >= startOfToday) {
    return "Today";
  }

  return updated >= startOfToday - 7 * DAY_MS ? "Previous 7 Days" : "Earlier";
}

/** Splits an already sorted list (pinned first, then newest) into date sections. */
export function groupNotes(notes: NoteItem[], now = new Date()): NoteGroup[] {
  const startOfToday = new Date(now).setHours(0, 0, 0, 0);
  const groups: NoteGroup[] = [];

  for (const note of notes) {
    const title = groupTitle(note, startOfToday);
    const last = groups.at(-1);

    if (last?.title === title) {
      last.notes.push(note);
    } else {
      groups.push({ title, notes: [note] });
    }
  }

  return groups;
}
