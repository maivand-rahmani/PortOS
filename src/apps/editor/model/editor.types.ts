import type { AbsolutePath } from "@/entities/file-system";

// ── Editor Mode ─────────────────────────────────────────

export type EditorMode = "plaintext" | "markdown" | "json" | "code";

// ── Editor Document ─────────────────────────────────────

export type EditorDocument = {
  nodeId: string;
  path: AbsolutePath;
  name: string;
  extension: string;
  mode: EditorMode;
  content: string;
  savedContent: string;
  version: number;
};

// ── Mode Detection ──────────────────────────────────────

const MODE_MAP: Record<string, EditorMode> = {
  txt: "plaintext",
  md: "markdown",
  json: "json",
  csv: "plaintext",
  html: "code",
  css: "code",
  ts: "code",
  tsx: "code",
  js: "code",
  jsx: "code",
};

export function detectEditorMode(extension: string): EditorMode {
  return MODE_MAP[extension.toLowerCase()] ?? "plaintext";
}

// ── Text Statistics ─────────────────────────────────────

export function computeTextStats(content: string): {
  wordCount: number;
  lineCount: number;
  charCount: number;
} {
  const charCount = content.length;
  const lineCount = content === "" ? 1 : content.split("\n").length;
  const trimmed = content.trim();
  const wordCount = trimmed === "" ? 0 : trimmed.split(/\s+/).length;

  return { wordCount, lineCount, charCount };
}

// ── Undo Constants ──────────────────────────────────────

export const MAX_UNDO_STACK = 100;
export const UNDO_DEBOUNCE_MS = 500;
export const AUTO_SAVE_DELAY_MS = 1500;
