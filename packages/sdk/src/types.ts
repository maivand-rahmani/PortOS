/** The contract between PortOS and its apps. PortOS itself builds against these types. */
import type { ButtonHTMLAttributes, ComponentType, InputHTMLAttributes, ReactNode, SVGProps } from "react";

// ── Files ───────────────────────────────────────────────

type NodeBase = {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  isHidden: boolean;
  /** Where a trashed node came from, so that it can be put back. */
  trashedFrom?: { parentId: string; name: string };
};

export type FileNode = NodeBase & {
  type: "file";
  extension: string;
  mimeType: string;
  size: number;
  version: number;
  /** Holds bytes, not text: read it with `readBlob`. */
  binary?: boolean;
};

export type DirectoryNode = NodeBase & { type: "directory" };

export type FileSystemNode = FileNode | DirectoryNode;

/** "error" rejects when the name is taken. "rename" picks a free name. */
export type ConflictPolicy = "error" | "rename";

export type FileChange = {
  type: "created" | "written" | "renamed" | "moved" | "trashed" | "restored" | "deleted" | "reset";
  ids: string[];
  paths: string[];
  remote: boolean;
};

/** The filesystem every app shares with the desktop. Deleting means moving to the Trash. */
export type PortosFiles = {
  subscribe: (listener: (change: FileChange) => void | Promise<void>) => () => void;
  resolve: (path: string) => Promise<FileSystemNode | null>;
  pathOf: (id: string) => Promise<string | null>;
  stat: (id: string) => Promise<FileSystemNode | null>;
  list: (directoryId: string | null) => Promise<FileSystemNode[]>;
  readText: (id: string) => Promise<{ node: FileNode; content: string; trashed: boolean }>;
  createFile: (parentId: string, name: string, text?: string, onConflict?: ConflictPolicy) => Promise<FileNode>;
  createDirectory: (parentId: string, name: string, onConflict?: ConflictPolicy) => Promise<DirectoryNode>;
  ensureDirectory: (path: string) => Promise<DirectoryNode>;
  /** Stores any bytes: a photo, a video, an archive. Short UTF-8 text stays editable text. */
  importFile: (parentId: string, name: string, data: Blob, onConflict?: ConflictPolicy) => Promise<FileNode>;
  /** The bytes of any file, text or not. */
  readBlob: (id: string) => Promise<{ node: FileNode; blob: Blob }>;
  write: (id: string, text: string, options?: { expectedVersion?: number }) => Promise<FileNode>;
  writeFileIn: (parentId: string, name: string, text: string, options?: { append?: boolean }) => Promise<FileNode>;
  trash: (id: string) => Promise<unknown>;
};

// ── Apps ────────────────────────────────────────────────

export type AppIcon = ComponentType<SVGProps<SVGSVGElement>>;

export type AppComponentProps = {
  processId: string;
  windowId: string;
};

export type AppWindowConfig = {
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  launchMaximized?: boolean;
  /** "unified" removes the title bar; the app draws a toolbar marked `data-window-drag`. */
  chrome?: "titlebar" | "unified";
};

export type LoadedAppModule = { component: ComponentType<AppComponentProps> };

/** What a command gets when the shell runs it. */
export type CommandContext<Files = PortosFiles> = {
  args: string[];
  env: Record<string, string>;
  /** The current directory: its id and its path. */
  cwd: { id: string; path: string };
  stdin: {
    /** False when the input comes from a pipe or a file. */
    isTerminal: boolean;
    /** The next line, or null at end of input. */
    readLine: () => Promise<string | null>;
    readAll: () => Promise<string>;
  };
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  /** Aborted by Ctrl+C. */
  signal: AbortSignal;
  files: Files;
  /** Turns a command argument into an absolute path. */
  resolvePath: (input: string) => string;
};

export type AppCommand<Files = PortosFiles> = {
  name: string;
  summary: string;
  usage?: string;
  /** Returns the exit code. */
  run: (context: CommandContext<Files>) => Promise<number>;
};

export type AppConfig<Command = AppCommand> = {
  id: string;
  name: string;
  description: string;
  icon: AppIcon;
  tint: string;
  /** Filter chip in the Apps panel. Not set: "Other". */
  category?: string;
  /** Place in the Dock and on the phone's home screen. Lower comes first. */
  order?: number;
  window: AppWindowConfig;
  load: () => Promise<LoadedAppModule>;
  /** File extensions this app opens. "text/*" takes any other text file. */
  opens?: string[];
  /** The file manager: folders and files that no app opens are shown in it. */
  opensFolders?: boolean;
  /** Commands this app adds to the shell. */
  commands?: Command[];
};

// ── Running system ──────────────────────────────────────

export type Device = {
  /** A phone-sized screen: PortOS shows one full-screen app at a time. */
  isPhone: boolean;
  /** The main pointer is a finger. */
  isTouch: boolean;
};

export type Notification = {
  title: string;
  body?: string;
  level?: "info" | "success" | "warning" | "error";
  appId?: string;
};

// ── Interface parts ─────────────────────────────────────

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "primary" | "destructive";
};

export type SegmentedProps<T extends string = string> = {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: ReactNode; title?: string }>;
  onChange: (value: T) => void;
  className?: string;
};

export type PortosUi = {
  Button: ComponentType<ButtonProps>;
  IconButton: ComponentType<ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; label: string }>;
  Segmented: ComponentType<SegmentedProps>;
  SearchField: ComponentType<InputHTMLAttributes<HTMLInputElement>>;
  Switch: ComponentType<{ checked: boolean; onChange: (next: boolean) => void; label: string }>;
  Slider: ComponentType<{ value: number; onChange: (next: number) => void; label: string; min?: number; max?: number }>;
  Toolbar: ComponentType<{ children?: ReactNode; className?: string; inset?: boolean }>;
  ToolbarTitle: ComponentType<{ title: string; subtitle?: string }>;
  ToolbarGroup: ComponentType<{ children: ReactNode; className?: string }>;
  Sidebar: ComponentType<{ children: ReactNode; className?: string; strip?: boolean }>;
  SidebarSection: ComponentType<{ title?: string; children: ReactNode }>;
  SidebarItem: ComponentType<
    ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode; selected?: boolean; detail?: ReactNode }
  >;
  Group: ComponentType<{ title?: string; children: ReactNode; className?: string }>;
  Row: ComponentType<{ label: ReactNode; detail?: ReactNode; children?: ReactNode }>;
  BackButton: ComponentType<{ label: string; onClick: () => void }>;
};

/** Everything PortOS provides to apps at run time. */
export type PortosHost = {
  files: PortosFiles;
  useDevice: () => Device;
  useWindowState: <T extends Record<string, unknown>>(windowId: string) => readonly [Partial<T>, (next: Partial<T>) => void];
  useAppRequest: <T>(windowId: string, ready: boolean, handle: (request: T) => void) => void;
  useIsActiveWindow: (windowId: string) => boolean;
  useUnsavedWork: (windowId: string, unsaved: boolean) => void;
  useCloseGuard: (windowId: string, guard: () => boolean | Promise<boolean>) => void;
  useBackHandler: (windowId: string, active: boolean, onBack: () => void) => void;
  addWindowCleanup: (windowId: string, cleanup: () => void) => void;
  closeWindow: (windowId: string) => void;
  openApp: (appId: string) => Promise<unknown>;
  openAppWith: (appId: string, state: Record<string, unknown>) => Promise<void>;
  openNode: (nodeId: string) => Promise<unknown>;
  notify: (input: Notification) => void;
  ui: PortosUi;
};
