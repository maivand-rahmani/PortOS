/** One slide, `time` seconds after it appeared, on a 1080×1920 canvas. */
import type { Slide, Theme } from "../../model/slides";
import type { Lang } from "../../model/types";
import { HEIGHT, paintBlock, WIDTH } from "./blocks";
import { clip, font, wrap } from "./text";

/** Long enough for everything to have arrived: what a saved card shows. */
export const SETTLED = 30;

const ease = (value: number) => 1 - (1 - Math.min(Math.max(value, 0), 1)) ** 3;

function backdrop(ctx: CanvasRenderingContext2D, [deep, mid, bright]: Theme, time: number) {
  const base = ctx.createLinearGradient(0, 0, WIDTH * 0.4, HEIGHT);

  base.addColorStop(0, mid);
  base.addColorStop(0.65, deep);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = (x: number, y: number, radius: number, color: string, alpha: number) => {
    const fade = ctx.createRadialGradient(x, y, 0, x, y, radius);

    fade.addColorStop(0, color);
    fade.addColorStop(1, `${color}00`);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
  };
  const drift = Math.min(time, SETTLED) * 0.25;

  glow(900 + Math.sin(drift) * 120, 260 + Math.cos(drift) * 90, 620, bright, 0.34);
  glow(80 + Math.cos(drift * 0.8) * 140, 1620 + Math.sin(drift * 0.8) * 100, 760, mid, 0.7);

  // Rings, so that a still card isn't flat.
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 3;
  for (let radius = 160; radius <= 640; radius += 120) {
    ctx.beginPath();
    ctx.arc(WIDTH + 40, HEIGHT - 260, radius + Math.sin(drift + radius) * 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawSlide(
  ctx: CanvasRenderingContext2D,
  slide: Slide,
  time: number,
  lang: Lang,
  footer: string,
) {
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  backdrop(ctx, slide.theme, time);

  ctx.font = font(36, 700);
  ctx.fillStyle = slide.theme[2];
  ctx.fillText(slide.kicker.toUpperCase(), 90, 170);
  ctx.font = font(72, 800);
  ctx.fillStyle = "#ffffff";

  const title = wrap(ctx, slide.title, WIDTH - 180, 2);

  title.forEach((row, index) => ctx.fillText(row, 90, 260 + index * 84));

  const painted = slide.blocks.map((block) => paintBlock(ctx, block, slide.theme, lang));
  const gap = 46;
  const height = painted.reduce((sum, block) => sum + block.height, gap * (painted.length - 1));
  const from = 300 + title.length * 84;
  const room = HEIGHT - 170 - from;
  const scale = Math.min(1, room / height);
  let top = from + Math.max(0, (room - height * scale) / 2);

  ctx.translate((WIDTH * (1 - scale)) / 2, top);
  ctx.scale(scale, scale);
  top = 0;

  painted.forEach((block, index) => {
    const arrived = ease((time - 0.15 - index * 0.22) / 0.55);

    ctx.globalAlpha = arrived;
    block.draw(top + (1 - arrived) * 60, ease((time - 0.25 - index * 0.22) / 1.3));
    top += block.height + gap;
  });

  ctx.restore();
  ctx.save();
  ctx.font = font(32, 600);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.textAlign = "center";
  ctx.fillText(clip(ctx, footer, WIDTH - 120), WIDTH / 2, HEIGHT - 70);
  ctx.restore();
}
