/** The link that opens PortOS straight into a room. The shell reads `open` and passes the rest to the app. */
export function inviteLink(origin: string, roomId: string) {
  return `${origin}/?open=watch-together&room=${encodeURIComponent(roomId)}`;
}

/** A room id from an invite link or a bare code, or null. */
export function parseRoomId(input: string): string | null {
  const text = input.trim();

  if (/^[a-f0-9]{12}$/.test(text)) {
    return text;
  }

  try {
    const room = new URL(text).searchParams.get("room");

    return room && /^[a-f0-9]{12}$/.test(room) ? room : null;
  } catch {
    return null;
  }
}
