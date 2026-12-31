import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "./protocol";

/** The link that opens PortOS straight into a room. The shell reads `open` and passes the rest to the app. */
export function inviteLink(origin: string, roomId: string) {
  return `${origin}/?open=watch-together&room=${encodeURIComponent(roomId)}`;
}

const ROOM_CODE = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

/** A room code from an invite link or a bare code, or null. */
export function parseRoomId(input: string): string | null {
  const text = input.trim();

  // Phones like to capitalize the first letter of what you type.
  if (ROOM_CODE.test(text.toLowerCase())) {
    return text.toLowerCase();
  }

  try {
    const room = new URL(text).searchParams.get("room");

    return room && ROOM_CODE.test(room) ? room : null;
  } catch {
    return null;
  }
}
