"use client";

import type { AppComponentProps } from "@/entities/app";

import { useEditor } from "../../model/use-editor";
import { useScriptRun } from "../../model/use-script-run";
import { EditorNotice } from "../editor-notice/editor-notice";
import { EditorToolbar } from "../editor-toolbar/editor-toolbar";
import { EditorEmpty } from "../editor-empty/editor-empty";
import { EditorCanvas } from "../editor-canvas/editor-canvas";
import { EditorPreview } from "../editor-preview/editor-preview";
import { EditorStatus } from "../editor-status/editor-status";
import { EditorRunOutput } from "../editor-run-output/editor-run-output";

// ── Component ───────────────────────────────────────────

export function EditorApp({ windowId }: AppComponentProps) {
  const editor = useEditor(windowId);
  const script = useScriptRun(editor.document?.path, editor.save);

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
        onRun={editor.document.extension === "sh" ? script.start : undefined}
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

      {editor.problem === "conflict" && (
        <EditorNotice
          message="This file was changed somewhere else while you were editing it."
          actions={[
            { label: "Use theirs", onClick: editor.reload },
            { label: "Keep mine", onClick: editor.overwrite },
          ]}
        />
      )}
      {editor.problem === "trashed" && (
        <EditorNotice
          message="This file is in the Trash. Put it back to keep saving."
          actions={[{ label: "Put Back", onClick: editor.restore }]}
        />
      )}
      {editor.problem === "deleted" && (
        <EditorNotice
          message="This file was deleted. Your text is still here."
          actions={[{ label: "Save a Copy", onClick: editor.saveCopy }]}
        />
      )}
      {editor.closeBlocked && (
        <EditorNotice
          message="The window stayed open because your changes aren't saved."
          actions={[{ label: "Close Without Saving", onClick: editor.closeAnyway }]}
        />
      )}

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
          // Too narrow for both: the preview button switches between them.
          className={isMarkdownSplit ? "@max-xl:hidden" : undefined}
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

      {script.result && <EditorRunOutput result={script.result} onStop={script.stop} onClose={script.close} />}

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
