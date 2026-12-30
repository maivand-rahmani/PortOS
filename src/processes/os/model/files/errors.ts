export type FsErrorCode =
  | "not-found"
  | "exists"
  | "not-a-directory"
  | "is-a-directory"
  | "not-empty"
  | "conflict"
  | "invalid"
  | "protected"
  | "no-space"
  | "unavailable";

/** Every failed file operation rejects with one of these, so apps can report it. */
export class FsError extends Error {
  constructor(
    readonly code: FsErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "FsError";
  }
}

export function toFsError(error: unknown): FsError {
  if (error instanceof FsError) {
    return error;
  }

  if (error instanceof Error && error.name === "QuotaExceededError") {
    return new FsError("no-space", "There is not enough storage space.");
  }

  const detail = error instanceof Error && error.message ? ` (${error.message})` : "";

  return new FsError("unavailable", `Storage failed${detail}.`);
}
