/** The parts of the v86 emulator that PortOS uses, including its in-memory 9p filesystem. */
export type Inode = {
  mode: number;
  size: number;
  status: number;
  direntries: Map<string, number>;
};

export type GuestDisk = {
  inodes: Inode[];
  CreateDirectory: (name: string, parentId: number) => number;
  CreateBinaryFile: (name: string, parentId: number, data: Uint8Array) => Promise<number>;
  Unlink: (parentId: number, name: string) => number;
  Rename: (fromParent: number, fromName: string, toParent: number, toName: string) => Promise<number>;
  Read: (id: number, offset: number, count: number) => Promise<Uint8Array | null>;
  Write: (id: number, offset: number, count: number, data: Uint8Array) => Promise<void>;
  ChangeSize: (id: number, size: number) => Promise<void>;
};

export type DownloadProgress = { file_name: string; loaded: number; total: number };

export type Machine = {
  fs9p: GuestDisk;
  add_listener: {
    (event: "serial0-output-byte" | "serial1-output-byte" | "serial2-output-byte", listener: (byte: number) => void): void;
    (event: "virtio-console0-output-bytes", listener: (bytes: Uint8Array) => void): void;
    (event: "download-progress", listener: (progress: DownloadProgress) => void): void;
    (event: "emulator-loaded", listener: () => void): void;
    (event: "download-error", listener: () => void): void;
  };
  bus: { send: (event: "virtio-console0-input-bytes", bytes: Uint8Array) => void };
  serial_send_bytes: (port: number, data: Uint8Array) => void;
  run: () => void;
  destroy: () => Promise<void>;
};
