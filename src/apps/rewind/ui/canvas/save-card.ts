/** Turns a slide into a picture and hands it to the phone's share sheet, or downloads it. */
import type { Slide } from "../../model/slides";
import type { Lang } from "../../model/types";
import { HEIGHT, WIDTH } from "./blocks";
import { drawSlide, SETTLED } from "./draw-slide";

async function render(slide: Slide, lang: Lang, footer: string) {
  const canvas = document.createElement("canvas");

  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const ctx = canvas.getContext("2d");

  if (!ctx) throw new Error("no-canvas");

  drawSlide(ctx, slide, SETTLED, lang, footer);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));

  if (!blob) throw new Error("no-canvas");

  return new File([blob], `rewind-${slide.id}.png`, { type: "image/png" });
}

export async function saveCard(slide: Slide, lang: Lang, footer: string, share: boolean) {
  const file = await render(slide, lang, footer);

  if (share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });

      return;
    } catch (error) {
      // Closing the share sheet is not a failure. Anything else falls back to a download.
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
