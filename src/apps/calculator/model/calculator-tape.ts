import type { NotesExternalRequestDetail } from "@/shared/lib";
import { PERSISTED_FILE_PATHS } from "@/shared/lib";
import { readJsonAtPath, writeJsonAtPath } from "@/processes/os/model/files/path-files";

import type { CalculationTapeEntry } from "./types";

const MAX_TAPE_ENTRIES = 10;

export const CALCULATOR_WORKING_TAPE_TITLE = "Calculator Working Tape";

function sortTape(entries: CalculationTapeEntry[]) {
  return [...entries].sort((left, right) => {
    if (left.pinned !== right.pinned) {
      return Number(right.pinned) - Number(left.pinned);
    }

    return right.createdAt.localeCompare(left.createdAt);
  });
}

export function formatTapeTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function isCalculationTapeEntry(entry: unknown): entry is CalculationTapeEntry {
  if (!entry || typeof entry !== "object") {
    return false;
  }

  const candidate = entry as CalculationTapeEntry;

  return (
    typeof candidate.id === "string" &&
    typeof candidate.expression === "string" &&
    typeof candidate.result === "string" &&
    typeof candidate.createdAt === "string" &&
    typeof candidate.pinned === "boolean"
  );
}

export async function loadCalculatorTape() {
  const parsed = await readJsonAtPath<CalculationTapeEntry[]>(
    PERSISTED_FILE_PATHS.calculatorTape,
  );

  if (!parsed) {
    return [] satisfies CalculationTapeEntry[];
  }

  return sortTape(parsed.filter(isCalculationTapeEntry)).slice(0, MAX_TAPE_ENTRIES);
}

export async function saveCalculatorTape(entries: CalculationTapeEntry[]) {
  await writeJsonAtPath(
    PERSISTED_FILE_PATHS.calculatorTape,
    sortTape(entries).slice(0, MAX_TAPE_ENTRIES),
  );
}

export function createCalculatorTapeEntry(expression: string, result: string): CalculationTapeEntry {
  return {
    id: crypto.randomUUID(),
    expression,
    result,
    createdAt: new Date().toISOString(),
    pinned: false,
  };
}

export function addCalculatorTapeEntry(entries: CalculationTapeEntry[], entry: CalculationTapeEntry) {
  return sortTape(
    [entry, ...entries.filter((item) => item.expression !== entry.expression || item.result !== entry.result)].slice(
      0,
      MAX_TAPE_ENTRIES,
    ),
  );
}

export function toggleTapeEntryPin(entries: CalculationTapeEntry[], entryId: string) {
  return sortTape(
    entries.map((entry) => (entry.id === entryId ? { ...entry, pinned: !entry.pinned } : entry)),
  );
}

export function buildCalculatorTapeNoteRequest(entry: CalculationTapeEntry): NotesExternalRequestDetail {
  return {
    mode: "upsert",
    title: CALCULATOR_WORKING_TAPE_TITLE,
    body: [
      `${formatTapeTimestamp(entry.createdAt)}`,
      `${entry.expression} = ${entry.result}`,
      "Source: PortOS Calculator",
    ].join("\n"),
    tags: ["calculator", "working-tape"],
    pinned: true,
    selectAfterWrite: true,
    source: "Calculator working tape",
  };
}
