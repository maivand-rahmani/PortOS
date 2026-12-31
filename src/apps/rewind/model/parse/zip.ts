/** Just enough of the zip format to open a chat export, with no dependency. */
export type ZipEntry = { name: string; read: () => Promise<Uint8Array<ArrayBuffer>> };

const END_OF_DIRECTORY = 0x06054b50;
const DIRECTORY_ENTRY = 0x02014b50;

export const isZip = (bytes: Uint8Array) => bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4;

async function inflate(data: Uint8Array<ArrayBuffer>) {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));

  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export function readZip(bytes: Uint8Array<ArrayBuffer>): ZipEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;

  while (end >= 0 && view.getUint32(end, true) !== END_OF_DIRECTORY) {
    end -= 1;
  }

  if (end < 0) {
    throw new Error("damaged-zip");
  }

  const entries: ZipEntry[] = [];
  let offset = view.getUint32(end + 16, true);

  for (let index = view.getUint16(end + 10, true); index > 0; index -= 1) {
    if (view.getUint32(offset, true) !== DIRECTORY_ENTRY) {
      throw new Error("damaged-zip");
    }

    const method = view.getUint16(offset + 10, true);
    const size = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const skip = view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
    const local = view.getUint32(offset + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(offset + 46, offset + 46 + nameLength));

    entries.push({
      name,
      read: async () => {
        const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
        const data = bytes.slice(start, start + size);

        if (method !== 0 && method !== 8) {
          throw new Error("damaged-zip");
        }

        return method === 0 ? data : inflate(data);
      },
    });
    offset += 46 + nameLength + skip;
  }

  return entries;
}
