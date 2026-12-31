/** What the two devices and the pairing server say to each other. */

/** No 0/o, 1/i/l: the code gets read out and typed by hand. */
export const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const CODE_LENGTH = 6;

/** Connection details that one device passes to the other through the server. */
export type Signal =
  | { kind: "offer" | "answer"; sdp: string }
  | { kind: "candidate"; candidate: RTCIceCandidateInit };

export type Member = { code: string; token: string };

export type SignalRequest =
  | { type: "open" }
  | { type: "join"; code: string }
  | ({ type: "send"; signal: Signal } & Member)
  | ({ type: "poll" } & Member)
  | ({ type: "close" } & Member);

export type PollReply = {
  /** Whether the other device is in the room. */
  peer: boolean;
  signals: Signal[];
};

export type SignalFailure = { error: string };

const CODE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** A code from what someone typed or pasted: a bare code or a whole link. Null if neither. */
export function parseCode(input: string): string | null {
  // Phones capitalize the first letter, and people copy the space the screen shows.
  const bare = input.replace(/[\s-]/g, "").toLowerCase();

  if (CODE.test(bare)) {
    return bare;
  }

  try {
    const code = new URL(input.trim()).searchParams.get("code")?.toLowerCase();

    return code && CODE.test(code) ? code : null;
  } catch {
    return null;
  }
}

/** The link that opens PortOS straight into the pairing. */
export const pairingLink = (origin: string, code: string) => `${origin}/?open=beam&code=${code}`;

export const formatCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;
