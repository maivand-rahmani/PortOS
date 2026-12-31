"use client";

import { motion, useReducedMotion } from "framer-motion";

import type { AppComponentProps } from "@/entities/app";
import { useDevice } from "@/processes/os/sdk";

import { useFilesApp } from "../../model/use-files-app";
import { useRecents } from "../../model/use-recents";
import { FilesSidebar } from "../files-sidebar/files-sidebar";
import { FilesToolbar } from "../files-toolbar/files-toolbar";
import { FilesBreadcrumb } from "../files-breadcrumb/files-breadcrumb";
import { FilesGrid } from "../files-grid/files-grid";
import { FilesList } from "../files-list/files-list";
import { FilesPreview } from "../files-preview/files-preview";
import { FilesContextMenu } from "../files-context-menu/files-context-menu";

export function FilesApp({ windowId }: AppComponentProps) {
  const reduceMotion = useReducedMotion();
  const files = useFilesApp(windowId);
  const { isRecents, recentNodes, setRecents } = useRecents(files.currentDirId);
  const { isTouch } = useDevice();
  // A finger opens with one tap, and touch and hold shows the menu. A mouse selects first.
  const select = isTouch ? (nodeId: string) => files.openNode(nodeId) : files.selectNode;

  if (!files.fsHydrated) {
    return (
      <div className="flex h-full items-center justify-center bg-files-bg text-[13px] text-files-text-secondary">
        Loading…
      </div>
    );
  }

  const canCreate = files.currentDirId !== null;
  const hasClipboard =
    files.fsClipboard !== null && files.fsClipboard.nodeIds.length > 0;

  // If searching, show search results instead of directory contents
  const displayNodes = files.isSearching
    ? files.fsSearchResults.map((r) => r.node)
    : isRecents
      ? recentNodes
      : files.visibleChildren;
  const title = isRecents ? "Recents" : (files.breadcrumbTrail.at(-1)?.name ?? "PortOS HD");

  const navigate = (nodeId: string | null) => {
    setRecents(false);
    files.navigateTo(nodeId);
  };

  const showRecents = () => {
    files.navigateTo(null);
    files.clearSelection();
    setRecents(true);
  };

  return (
    <motion.div
      initial={reduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
      animate={reduceMotion ? undefined : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="flex h-full flex-col overflow-hidden bg-files-bg"
      tabIndex={0}
      onKeyDown={(event) => {
        // Select All would otherwise pick the root folders hidden behind Recents.
        if (isRecents && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
          event.preventDefault();
          return;
        }

        files.handleKeyDown(event);
      }}
    >
      <div className="flex min-h-0 flex-1 @max-xl:flex-col">
        {/* Sidebar */}
        <FilesSidebar
          roots={files.sidebarRoots}
          currentDirId={files.currentDirId}
          onNavigate={navigate}
          isRecents={isRecents}
          onShowRecents={showRecents}
        />

        {/* Main content area */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <FilesToolbar
            title={title}
            viewMode={files.viewMode}
            searchQuery={files.searchQuery}
            showHidden={files.showHidden}
            canToggleHidden={!isRecents}
            canGoBack={files.canGoBack}
            canGoForward={files.canGoForward}
            onGoBack={() => {
              setRecents(false);
              files.goBack();
            }}
            onGoForward={files.goForward}
            canCreate={canCreate && !files.inTrash}
            onSetViewMode={files.setViewMode}
            onSetSearchQuery={files.setSearchQuery}
            onToggleHidden={files.toggleHidden}
            onCreateFile={files.createNewFile}
            onCreateFolder={files.createNewFolder}
          />

          {/* Search indicator */}
          {files.isSearching && (
            <div className="flex items-center gap-2 px-3 py-1.5 text-[12px] text-files-text-secondary">
              <span>
                {files.fsSearchResults.length} result{files.fsSearchResults.length !== 1 ? "s" : ""} for &quot;{files.searchQuery}&quot;
              </span>
            </div>
          )}

          {/* Content view */}
          <div className="relative flex min-h-0 flex-1">
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              {isRecents && displayNodes.length === 0 ? (
                <div className="flex flex-1 items-center justify-center text-[13px] text-files-text-secondary">
                  Files you create or change show up here
                </div>
              ) : files.viewMode === "grid" ? (
                <FilesGrid
                  nodes={displayNodes}
                  selectedNodeIds={files.selectedNodeIds}
                  renamingNodeId={files.renamingNodeId}
                  renameValue={files.renameValue}
                  onSelect={select}
                  onOpen={files.openNode}
                  onStartRename={files.startRename}
                  onCommitRename={files.commitRename}
                  onCancelRename={files.cancelRename}
                  onSetRenameValue={files.setRenameValue}
                  onContextMenu={files.openContextMenu}
                  onClearSelection={files.clearSelection}
                  onItemPointerDown={files.handleItemPointerDown}
                />
              ) : (
                <FilesList
                  nodes={displayNodes}
                  selectedNodeIds={files.selectedNodeIds}
                  renamingNodeId={files.renamingNodeId}
                  renameValue={files.renameValue}
                  onSelect={select}
                  onOpen={files.openNode}
                  onStartRename={files.startRename}
                  onCommitRename={files.commitRename}
                  onCancelRename={files.cancelRename}
                  onSetRenameValue={files.setRenameValue}
                  onContextMenu={files.openContextMenu}
                  onClearSelection={files.clearSelection}
                  onItemPointerDown={files.handleItemPointerDown}
                />
              )}
            </div>

            {/* Preview panel */}
            {files.previewNode && (
              <FilesPreview
                key={`${files.previewNode.id}:${files.previewNode.type === "file" ? files.previewNode.version : 0}`}
                node={files.previewNode}
                onClose={files.closePreview}
                readContent={files.fsReadContent}
              />
            )}
          </div>

          {/* Path bar */}
          <div className="flex h-7 shrink-0 items-center gap-2 border-t border-files-border pr-3 text-[11px] text-files-text-secondary">
            <div className="min-w-0 flex-1">
              {isRecents || files.isSearching ? null : (
                <FilesBreadcrumb trail={files.breadcrumbTrail} onNavigate={navigate} />
              )}
            </div>
            <span className="shrink-0">
              {displayNodes.length} item{displayNodes.length !== 1 ? "s" : ""}
              {files.selectedNodeIds.size > 0 ? ` (${files.selectedNodeIds.size} selected)` : ""}
              {hasClipboard
                ? `, ${files.fsClipboard!.nodeIds.length} in clipboard (${files.fsClipboard!.operation})`
                : ""}
            </span>
          </div>
        </div>
      </div>

      {/* Context menu */}
      {files.contextMenu && (
        <FilesContextMenu
          x={files.contextMenu.x}
          y={files.contextMenu.y}
          nodeId={files.contextMenu.nodeId}
          hasClipboard={hasClipboard}
          canCreate={canCreate && !files.inTrash}
          inTrash={files.inTrash}
          onRestore={files.restoreSelected}
          onEmptyTrash={files.emptyTrash}
          onClose={files.closeContextMenu}
          onOpen={files.openNode}
          onRename={files.startRename}
          onDelete={files.deleteSelected}
          onCut={files.cutSelected}
          onCopy={files.copySelected}
          onPaste={files.pasteHere}
          onCreateFile={files.createNewFile}
          onCreateFolder={files.createNewFolder}
        />
      )}
    </motion.div>
  );
}
