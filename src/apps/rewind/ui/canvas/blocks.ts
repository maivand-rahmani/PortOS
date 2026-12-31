/** One painter per kind of block. Each says how tall it is and draws itself from the top down. */
import { number } from "../../model/format";
import type { Block, Theme } from "../../model/slides";
import type { Lang } from "../../model/types";
import { clip, font, wrap } from "./text";

export const WIDTH = 1080;
export const HEIGHT = 1920;
const LEFT = 90;
const INNER = WIDTH - LEFT * 2;

export type Painted = {
  height: number;
  /** `grow` runs from 0 to 1 as the block arrives. */
  draw: (top: number, grow: number) => void;
};

type Painter<Kind extends Block["kind"]> = (
  ctx: CanvasRenderingContext2D,
  block: Extract<Block, { kind: Kind }>,
  theme: Theme,
  lang: Lang,
) => Painted;

const say = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) => {
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
};

/** Text at the largest size, up to `size`, that keeps it within `lines` lines. */
function fitted(ctx: CanvasRenderingContext2D, text: string, size: number, lines: number, weight: number) {
  let current = size;

  for (;;) {
    ctx.font = font(current, weight);

    const rows = wrap(ctx, text, INNER, lines + 1);

    if (rows.length <= lines || current <= size * 0.55) {
      return { size: current, rows: wrap(ctx, text, INNER, lines) };
    }

    current -= 6;
  }
}

function paragraph(ctx: CanvasRenderingContext2D, text: string, size: number, lines: number, weight: number, color: string): Painted {
  const fit = fitted(ctx, text, size, lines, weight);
  const step = fit.size * 1.18;

  return {
    height: fit.rows.length * step,
    draw: (top) => {
      ctx.font = font(fit.size, weight);
      fit.rows.forEach((row, index) => say(ctx, row, LEFT, top + index * step + fit.size, color));
    },
  };
}

const big: Painter<"big"> = (ctx, block, theme, lang) => ({
  height: 330,
  draw: (top, grow) => {
    let size = 260;

    ctx.font = font(size, 800);

    while (ctx.measureText(number(lang, block.value)).width > INNER && size > 100) {
      ctx.font = font((size -= 10), 800);
    }

    say(ctx, number(lang, block.value * grow), LEFT, top + 230, theme[2]);
    ctx.font = font(62, 700);
    say(ctx, clip(ctx, block.unit, INNER), LEFT, top + 310, "#ffffff");
  },
});

const bars: Painter<"bars"> = (ctx, block, theme) => ({
  height: block.rows.length * 128,
  draw: (top, grow) => {
    const max = Math.max(...block.rows.map((row) => row.value), 1);

    block.rows.forEach((row, index) => {
      const y = top + index * 128;

      ctx.font = font(44, 700);
      const value = row.text;
      const valueWidth = ctx.measureText(value).width;

      say(ctx, value, LEFT + INNER - valueWidth, y + 44, theme[2]);
      say(ctx, clip(ctx, row.label, INNER - valueWidth - 30), LEFT, y + 44, "#ffffff");
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.beginPath();
      ctx.roundRect(LEFT, y + 66, INNER, 30, 15);
      ctx.fill();
      ctx.fillStyle = index === 0 ? theme[2] : "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.roundRect(LEFT, y + 66, Math.max(30, (INNER * row.value * grow) / max), 30, 15);
      ctx.fill();
    });
  },
});

const columns: Painter<"columns"> = (ctx, block, theme) => ({
  height: 640,
  draw: (top, grow) => {
    const max = Math.max(...block.values, 1);
    const slot = INNER / block.values.length;
    const width = Math.min(slot * 0.7, 140);

    ctx.textAlign = "center";
    block.values.forEach((value, index) => {
      const x = LEFT + slot * index + slot / 2;
      const height = Math.max(8, (560 * value * grow) / max);

      ctx.fillStyle = value === max ? theme[2] : "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.roundRect(x - width / 2, top + 560 - height, width, height, Math.min(width / 2, 24));
      ctx.fill();
      ctx.font = font(34, 600);
      say(ctx, block.labels[index], x, top + 620, "rgba(255,255,255,0.7)");
    });
    ctx.textAlign = "left";
  },
});

/** Twenty-four hours round a dial, midnight at the top. */
const clock: Painter<"clock"> = (ctx, block, theme) => ({
  height: 800,
  draw: (top, grow) => {
    const x = WIDTH / 2;
    const y = top + 400;
    const max = Math.max(...block.hours, 1);

    ctx.lineCap = "round";
    ctx.lineWidth = 30;
    block.hours.forEach((value, hour) => {
      const angle = (hour / 24) * Math.PI * 2 - Math.PI / 2;
      const length = 160 * (value / max) * grow;

      ctx.strokeStyle = hour < 5 ? theme[2] : "rgba(255,255,255,0.7)";
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(angle) * 170, y + Math.sin(angle) * 170);
      ctx.lineTo(x + Math.cos(angle) * (171 + length), y + Math.sin(angle) * (171 + length));
      ctx.stroke();
    });
    ctx.textAlign = "center";
    ctx.font = font(84, 800);
    say(ctx, block.caption, x, y + 28, "#ffffff");
    ctx.font = font(34, 600);
    for (const [label, dx, dy] of [["00", 0, -365], ["06", 370, 12], ["12", 0, 390], ["18", -370, 12]] as const) {
      say(ctx, label, x + dx, y + dy, "rgba(255,255,255,0.55)");
    }
    ctx.textAlign = "left";
  },
});

const chips: Painter<"chips"> = (ctx, block, theme) => {
  ctx.font = font(46, 700);

  let x = 0;
  let row = 0;
  const places = block.items.map((item) => {
    const text = clip(ctx, item, INNER - 68);
    const width = ctx.measureText(text).width + 68;

    if (x > 0 && x + width > INNER) {
      x = 0;
      row += 1;
    }

    const place = { text, x, row, width };

    x += width + 18;

    return place;
  });
  const title = block.title ? 70 : 0;

  return {
    height: title + (row + 1) * 108,
    draw: (top) => {
      if (block.title) {
        ctx.font = font(40, 700);
        say(ctx, clip(ctx, block.title, INNER), LEFT, top + 40, theme[2]);
      }

      ctx.font = font(46, 700);
      places.forEach((place) => {
        const y = top + title + place.row * 108;

        ctx.fillStyle = "rgba(255,255,255,0.14)";
        ctx.beginPath();
        ctx.roundRect(LEFT + place.x, y, place.width, 90, 45);
        ctx.fill();
        say(ctx, place.text, LEFT + place.x + 34, y + 61, "#ffffff");
      });
    },
  };
};

const quote: Painter<"quote"> = (ctx, block, theme) => {
  const body = paragraph(ctx, `«${block.text}»`, 76, 9, 700, "#ffffff");
  const by = paragraph(ctx, block.by, 40, 2, 600, theme[2]);

  return {
    height: body.height + 40 + by.height,
    draw: (top, grow) => {
      body.draw(top, grow);
      by.draw(top + body.height + 40, grow);
    },
  };
};

export function paintBlock(ctx: CanvasRenderingContext2D, block: Block, theme: Theme, lang: Lang): Painted {
  switch (block.kind) {
    case "big":
      return big(ctx, block, theme, lang);
    case "hero":
      return paragraph(ctx, block.text, 150, 3, 800, "#ffffff");
    case "line":
      return paragraph(ctx, block.text, block.dim ? 40 : 52, 3, block.dim ? 500 : 700, block.dim ? "rgba(255,255,255,0.68)" : "#ffffff");
    case "bars":
      return bars(ctx, block, theme, lang);
    case "columns":
      return columns(ctx, block, theme, lang);
    case "clock":
      return clock(ctx, block, theme, lang);
    case "chips":
      return chips(ctx, block, theme, lang);
    case "quote":
      return quote(ctx, block, theme, lang);
  }
}
