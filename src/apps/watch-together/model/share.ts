import { inviteLink } from "./invite";
import { isTouchDevice } from "./touch";

/** Hands the invite to the phone's share sheet, or copies it. "show" means neither worked. */
export async function shareInvite(roomId: string): Promise<"shared" | "copied" | "show"> {
  const url = inviteLink(window.location.origin, roomId);

  if (isTouchDevice() && navigator.share) {
    try {
      await navigator.share({ title: "Couch", text: "Watch with me", url });

      return "shared";
    } catch (error) {
      // Closing the share sheet is a choice, not a failure.
      if (error instanceof Error && error.name === "AbortError") {
        return "shared";
      }
    }
  }

  try {
    await navigator.clipboard.writeText(url);

    return "copied";
  } catch {
    return "show";
  }
}
