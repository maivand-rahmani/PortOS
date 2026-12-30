"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Eye, EyeOff, FilePlus, FolderPlus, Grid2X2, List, Search } from "lucide-react";

import { IconButton, SearchField, Segmented, Toolbar, ToolbarGroup, ToolbarTitle } from "@/shared/ui/mac";

import type { FilesViewMode } from "../../model/use-files-app";

type FilesToolbarProps = {
  title: string;
  viewMode: FilesViewMode;
  searchQuery: string;
  showHidden: boolean;
  canToggleHidden: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  canCreate: boolean;
  onSetViewMode: (mode: FilesViewMode) => void;
  onSetSearchQuery: (query: string) => void;
  onToggleHidden: () => void;
  onCreateFile: () => void;
  onCreateFolder: () => void;
};

export function FilesToolbar({
  title,
  viewMode,
  searchQuery,
  showHidden,
  canToggleHidden,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  canCreate,
  onSetViewMode,
  onSetSearchQuery,
  onToggleHidden,
  onCreateFile,
  onCreateFolder,
}: FilesToolbarProps) {
  const [isSearchOpen, setSearchOpen] = useState(false);
  const showSearch = isSearchOpen || searchQuery !== "";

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
      {canToggleHidden ? (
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
      ) : null}
      {showSearch ? (
        <SearchField
          autoFocus
          className="w-36 min-w-0"
          placeholder="Search"
          value={searchQuery}
          onBlur={() => setSearchOpen(false)}
          onChange={(event) => onSetSearchQuery(event.target.value)}
          onKeyDown={(event) => {
            event.stopPropagation();

            if (event.key === "Escape") {
              onSetSearchQuery("");
              setSearchOpen(false);
            }
          }}
        />
      ) : (
        <ToolbarGroup>
          <IconButton label="Search" onClick={() => setSearchOpen(true)}>
            <Search className="h-4 w-4" />
          </IconButton>
        </ToolbarGroup>
      )}
    </Toolbar>
  );
}
