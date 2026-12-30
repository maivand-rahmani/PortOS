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

export type Machine = {
  fs9p: GuestDisk;
  add_listener: {
    (event: "serial0-output-byte", listener: (byte: number) => void): void;
    (event: "emulator-loaded", listener: () => void): void;
    (event: "download-error", listener: () => void): void;
  };
  serial_send_bytes: (port: number, data: Uint8Array) => void;
  run: () => void;
  destroy: () => Promise<void>;
};
