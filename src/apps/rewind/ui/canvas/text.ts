export const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif';

export const font = (size: number, weight = 600) => `${weight} ${size}px ${FONT}`;

/** Shortens one line until it fits, with an ellipsis. */
export function clip(ctx: CanvasRenderingContext2D, text: string, width: number) {
  if (ctx.measureText(text).width <= width) return text;

  const letters = Array.from(text);

  while (letters.length > 1 && ctx.measureText(`${letters.join("")}…`).width > width) {
    letters.pop();
  }

  return `${letters.join("")}…`;
}

/** Breaks text into at most `lines` lines. Words longer than a line are cut. */
export function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, lines = 3) {
  const result: string[] = [];
  let line = "";

  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;

    if (line && ctx.measureText(next).width > width) {
      result.push(line);
      line = word;
    } else {
      line = next;
    }
  }

  if (line) result.push(line);

  const shown = result.slice(0, lines);

  if (result.length > lines) shown[lines - 1] = `${shown[lines - 1]}…`;

  return shown.map((entry) => clip(ctx, entry, width));
}
