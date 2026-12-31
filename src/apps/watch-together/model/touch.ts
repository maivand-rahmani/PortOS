/** A finger, not a mouse: a phone or a tablet. */
export const isTouchDevice = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
