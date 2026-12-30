"use client";

import type { AppComponentProps } from "@/entities/app";

import { useEditor } from "../../model/use-editor";
import { EditorToolbar } from "../editor-toolbar/editor-toolbar";
import { EditorEmpty } from "../editor-empty/editor-empty";
import { EditorCanvas } from "../editor-canvas/editor-canvas";
import { EditorPreview } from "../editor-preview/editor-preview";
import { EditorStatus } from "../editor-status/editor-status";

// ── Component ───────────────────────────────────────────

export function EditorApp({ processId, windowId }: AppComponentProps) {
  const editor = useEditor(processId, windowId);

  // ── Loading state ───────────────────────────────────

  if (!editor.fsHydrated || editor.isLoading) {
    return (
      <div
        className="editor-app flex flex-col items-center justify-center w-full h-full select-none"
        style={{ background: "var(--editor-bg)" }}
      >
        <div
          className="text-sm animate-pulse"
          style={{ color: "var(--editor-text-secondary)" }}
        >
          Loading…
        </div>
      </div>
    );
  }

  // ── Empty state (no file open) ──────────────────────

  if (!editor.document) {
    return <EditorEmpty error={editor.error} onOpen={editor.openFile} />;
  }

  // ── Editor layout ───────────────────────────────────

  const isMarkdownSplit =
    editor.document.mode === "markdown" && editor.showPreview;

  return (
    <div
      className="editor-app flex flex-col w-full h-full overflow-hidden"
      style={{ background: "var(--editor-bg)" }}
      onKeyDown={editor.handleKeyDown}
    >
      {/* Toolbar */}
      <EditorToolbar
        mode={editor.document.mode}
        isDirty={editor.isDirty}
        isSaving={editor.isSaving}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
        showPreview={editor.showPreview}
        fileName={editor.document.name}
        onSave={editor.save}
        onUndo={editor.undo}
        onRedo={editor.redo}
        onTogglePreview={editor.togglePreview}
        onFormatJSON={editor.formatJSON}
        onInsertBold={editor.insertBold}
        onInsertItalic={editor.insertItalic}
        onInsertHeading={editor.insertHeading}
        onInsertCode={editor.insertCode}
        onInsertLink={editor.insertLink}
        onInsertList={editor.insertList}
        onInsertOrderedList={editor.insertOrderedList}
        onInsertQuote={editor.insertQuote}
      />

      {/* Error banner */}
      {editor.error && (
        <button
          type="button"
          onClick={editor.clearError}
          className="flex items-center gap-2 px-3 py-1.5 text-xs border-b shrink-0 text-left w-full"
          style={{
            background: "rgba(239, 68, 68, 0.08)",
            borderColor: "rgba(239, 68, 68, 0.2)",
            color: "#ef4444",
          }}
        >
          <span className="flex-1">{editor.error}</span>
          <span style={{ opacity: 0.5 }}>Click to dismiss</span>
        </button>
      )}

      {/* Main editing area */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <EditorCanvas
          content={editor.document.content}
          mode={editor.document.mode}
          textareaRef={editor.textareaRef}
          onContentChange={editor.updateContent}
          onKeyDown={editor.handleKeyDown}
          showLineNumbers={
            editor.document.mode === "code" ||
            editor.document.mode === "json" ||
            !isMarkdownSplit
          }
        />

        {isMarkdownSplit && (
          <EditorPreview content={editor.document.content} />
        )}
      </div>

      {/* Status bar */}
      <EditorStatus
        mode={editor.document.mode}
        wordCount={editor.wordCount}
        lineCount={editor.lineCount}
        charCount={editor.charCount}
        isDirty={editor.isDirty}
        isSaving={editor.isSaving}
        autoSaveEnabled={editor.autoSaveEnabled}
        lastSavedAt={editor.lastSavedAt}
        filePath={editor.document.path}
        jsonValid={editor.validateJSON}
        onToggleAutoSave={editor.toggleAutoSave}
      />
    </div>
  );
}
