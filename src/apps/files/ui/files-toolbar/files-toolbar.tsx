"use client";

import { ChevronLeft, ChevronRight, ChevronUp, Eye, EyeOff, FilePlus, FolderPlus, Grid2X2, List } from "lucide-react";

import { IconButton, SearchField, Segmented, Toolbar, ToolbarGroup, ToolbarTitle } from "@/shared/ui/mac";

import type { FilesViewMode } from "../../model/use-files-app";

type FilesToolbarProps = {
  title: string;
  viewMode: FilesViewMode;
  searchQuery: string;
  showHidden: boolean;
  canGoUp: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  canCreate: boolean;
  onSetViewMode: (mode: FilesViewMode) => void;
  onSetSearchQuery: (query: string) => void;
  onToggleHidden: () => void;
  onNavigateUp: () => void;
  onCreateFile: () => void;
  onCreateFolder: () => void;
};

export function FilesToolbar({
  title,
  viewMode,
  searchQuery,
  showHidden,
  canGoUp,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  canCreate,
  onSetViewMode,
  onSetSearchQuery,
  onToggleHidden,
  onNavigateUp,
  onCreateFile,
  onCreateFolder,
}: FilesToolbarProps) {
  return (
    <Toolbar>
      <ToolbarGroup>
        <IconButton label="Back" disabled={!canGoBack} onClick={onGoBack}>
          <ChevronLeft className="h-4 w-4" />
        </IconButton>
        <IconButton label="Forward" disabled={!canGoForward} onClick={onGoForward}>
          <ChevronRight className="h-4 w-4" />
        </IconButton>
      </ToolbarGroup>
      <IconButton label="Enclosing folder" disabled={!canGoUp} onClick={onNavigateUp}>
        <ChevronUp className="h-4 w-4" />
      </IconButton>
      <ToolbarTitle title={title} />
      <Segmented
        label="View"
        value={viewMode}
        onChange={onSetViewMode}
        options={[
          { value: "grid", title: "Icons", label: <Grid2X2 className="h-3.5 w-3.5" /> },
          { value: "list", title: "List", label: <List className="h-3.5 w-3.5" /> },
        ]}
      />
      <ToolbarGroup>
        {canCreate ? (
          <>
            <IconButton label="New file" onClick={onCreateFile}>
              <FilePlus className="h-4 w-4" />
            </IconButton>
            <IconButton label="New folder" onClick={onCreateFolder}>
              <FolderPlus className="h-4 w-4" />
            </IconButton>
          </>
        ) : null}
        <IconButton
          label={showHidden ? "Hide hidden files" : "Show hidden files"}
          active={showHidden}
          onClick={onToggleHidden}
        >
          {showHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </IconButton>
      </ToolbarGroup>
      <SearchField
        className="w-32 min-w-0"
        placeholder="Search"
        value={searchQuery}
        onChange={(event) => onSetSearchQuery(event.target.value)}
      />
    </Toolbar>
  );
}
