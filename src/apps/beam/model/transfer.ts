/**
 * Text and files over one ordered channel. One file travels at a time: a JSON header,
 * its bytes in pieces, then an end mark. The other device is not trusted with anything.
 */
export const MAX_FILE_BYTES = 1024 ** 3;
const MAX_CHUNK = 64 * 1024;
/** Longer text goes as a file: one message has a size limit. */
const MAX_TEXT_BYTES = 48 * 1024;
const PIECES_PER_BLOB = 128;

export type Status = "queued" | "sending" | "receiving" | "saving" | "done" | "cancelled" | "failed";

export type TransferItem = {
  id: string;
  direction: "out" | "in";
  status: Status;
  problem?: string;
} & (
  | { kind: "text"; text: string }
  | { kind: "file"; name: string; size: number; mime: string; moved: number; blob?: Blob; nodeId?: string }
);

export type Wire = {
  send: (data: string | ArrayBuffer) => void;
  /** Resolves when the channel has room for more. */
  drain: () => Promise<void>;
  maxMessageSize: number;
};

export type TransferEvents = {
  onItem: (item: TransferItem) => void;
  onChange: (id: string, change: Partial<Extract<TransferItem, { kind: "file" }>>) => void;
  /** Keeps a received file and says where. */
  save: (name: string, blob: Blob) => Promise<string>;
};

type Message =
  | { t: "text"; id: string; text: string }
  | { t: "file"; id: string; name: string; size: number; mime: string }
  | { t: "end" | "abort" | "saved"; id: string }
  | { t: "reject"; id: string; reason: string };

type Incoming = { id: string; name: string; size: number; mime: string; received: number; pieces: ArrayBuffer[]; blobs: Blob[]; dropped: boolean };

/** A name that is safe as a file name, whatever was sent. */
export function safeName(name: unknown) {
  const clean = (typeof name === "string" ? name : "")
    .replace(/[\u0000-\u001f\u007f/\\:*?"<>|]/g, "-")
    .trim()
    .slice(-120);

  return clean === "" || clean === "." || clean === ".." ? "file" : clean;
}

const problemOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong.");

export function createTransfer(wire: Wire, events: TransferEvents) {
  const queue: { id: string; blob: Blob; name: string }[] = [];
  const stopped = new Set<string>();
  let pumping = false;
  let incoming: Incoming | null = null;
  let closed = false;

  /** Our name for their item, and theirs again when we answer about it. */
  const inbound = (id: string) => `in:${id}`;
  const outbound = (id: string) => id.slice("in:".length);

  const post = (message: Message) => {
    if (!closed) {
      wire.send(JSON.stringify(message));
    }
  };

  async function sendOne({ id, blob, name }: (typeof queue)[number]) {
    const chunk = Math.min(MAX_CHUNK, wire.maxMessageSize);
    let moved = 0;

    post({ t: "file", id, name, size: blob.size, mime: blob.type });
    events.onChange(id, { status: "sending" });

    while (moved < blob.size) {
      await wire.drain();
      const piece = await blob.slice(moved, moved + chunk).arrayBuffer();

      if (closed || stopped.has(id)) {
        post({ t: "abort", id });
        return;
      }

      wire.send(piece);
      moved += piece.byteLength;
      events.onChange(id, { moved });
    }

    post({ t: "end", id });
    events.onChange(id, { status: "saving" });
  }

  async function pump() {
    if (pumping) {
      return;
    }

    pumping = true;

    for (let next = queue.shift(); next && !closed; next = queue.shift()) {
      try {
        await sendOne(next);
      } catch (error) {
        events.onChange(next.id, { status: "failed", problem: problemOf(error) });
      }
    }

    pumping = false;
  }

  function sendFile(blob: Blob, name: string) {
    const id = crypto.randomUUID();
    const tooBig = blob.size > MAX_FILE_BYTES;

    events.onItem({
      id,
      direction: "out",
      kind: "file",
      status: tooBig ? "failed" : "queued",
      problem: tooBig ? "Larger than 1 GB." : undefined,
      name: safeName(name),
      size: blob.size,
      mime: blob.type,
      moved: 0,
      blob,
    });

    if (!tooBig) {
      queue.push({ id, blob, name: safeName(name) });
      void pump();
    }
  }

  function sendText(text: string) {
    if (new TextEncoder().encode(text).length > MAX_TEXT_BYTES) {
      sendFile(new Blob([text], { type: "text/plain" }), "Text.txt");
      return;
    }

    const id = crypto.randomUUID();

    post({ t: "text", id, text });
    events.onItem({ id, direction: "out", kind: "text", status: "done", text });
  }

  /** Stops a file in either direction. */
  function cancel(id: string) {
    const waiting = queue.findIndex((entry) => entry.id === id);

    if (waiting >= 0) {
      queue.splice(waiting, 1);
    } else if (incoming?.id === id) {
      incoming = { ...incoming, dropped: true, pieces: [], blobs: [] };
      post({ t: "reject", id: outbound(id), reason: "Cancelled on the other device." });
    } else {
      stopped.add(id);
    }

    events.onChange(id, { status: "cancelled" });
  }

  function collect(data: ArrayBuffer) {
    const file = incoming;

    if (!file || file.dropped) {
      return;
    }

    file.received += data.byteLength;

    if (file.received > file.size) {
      file.dropped = true;
      events.onChange(file.id, { status: "failed", problem: "The file was larger than announced." });
      return;
    }

    file.pieces.push(data);

    // Folded into blobs as it grows, which the browser can keep out of memory.
    if (file.pieces.length >= PIECES_PER_BLOB) {
      file.blobs.push(new Blob(file.pieces.splice(0)));
    }

    events.onChange(file.id, { moved: file.received });
  }

  async function finish(file: Incoming) {
    const blob = new Blob([...file.blobs, ...file.pieces], { type: file.mime });

    if (blob.size !== file.size) {
      events.onChange(file.id, { status: "failed", problem: "Part of the file was lost." });
      post({ t: "reject", id: outbound(file.id), reason: "Part of the file was lost." });
      return;
    }

    events.onChange(file.id, { status: "saving", blob });

    try {
      const nodeId = await events.save(file.name, blob);

      events.onChange(file.id, { status: "done", nodeId });
      post({ t: "saved", id: outbound(file.id) });
    } catch (error) {
      // It still arrived: the person can save it to the device from the list.
      events.onChange(file.id, { status: "failed", problem: problemOf(error) });
      post({ t: "reject", id: outbound(file.id), reason: "The other device couldn't save it." });
    }
  }

  function receive(data: string | ArrayBuffer) {
    if (typeof data !== "string") {
      collect(data);
      return;
    }

    let message: Message;

    try {
      message = JSON.parse(data) as Message;
    } catch {
      return;
    }

    if (typeof message?.id !== "string") {
      return;
    }

    // Their ids can't collide with ours.
    const theirs = inbound(message.id);

    switch (message.t) {
      case "text":
        if (typeof message.text === "string") {
          events.onItem({ id: theirs, direction: "in", kind: "text", status: "done", text: message.text });
        }
        break;
      case "file": {
        if (!Number.isSafeInteger(message.size) || message.size < 0 || message.size > MAX_FILE_BYTES) {
          post({ t: "reject", id: message.id, reason: "The other device can't take a file this large." });
          return;
        }

        const name = safeName(message.name);
        const mime = typeof message.mime === "string" ? message.mime : "";

        incoming = { id: theirs, name, size: message.size, mime, received: 0, pieces: [], blobs: [], dropped: false };
        events.onItem({ id: theirs, direction: "in", kind: "file", status: "receiving", name, size: message.size, mime, moved: 0 });
        break;
      }
      case "end":
      case "abort": {
        const file = incoming;

        incoming = null;

        if (!file || file.id !== theirs || file.dropped) {
          return;
        }

        if (message.t === "abort") {
          events.onChange(theirs, { status: "cancelled" });
        } else {
          void finish(file);
        }
        break;
      }
      case "saved":
        events.onChange(message.id, { status: "done" });
        break;
      case "reject":
        stopped.add(message.id);
        events.onChange(message.id, { status: "failed", problem: String(message.reason).slice(0, 200) });
        break;
    }
  }

  return {
    sendFile,
    sendText,
    cancel,
    receive,
    close() {
      closed = true;
      queue.length = 0;
      incoming = null;
    },
  };
}

export type Transfer = ReturnType<typeof createTransfer>;

export const isUnfinished = (item: TransferItem) => ["queued", "sending", "receiving", "saving"].includes(item.status);
