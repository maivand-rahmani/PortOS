"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/shared/lib";

import type { Slide } from "../../model/slides";
import type { Lang } from "../../model/types";
import { HEIGHT, WIDTH } from "./blocks";
import { drawSlide, SETTLED } from "./draw-slide";

type Props = {
  slide: Slide;
  lang: Lang;
  footer: string;
  /** Seconds since the slide appeared, asked on every frame. Not given: a still picture. */
  clock?: () => number;
  /** Size of the bitmap against the full card. Small pictures need less memory. */
  scale?: number;
  className?: string;
};

const words = (slide: Slide) =>
  slide.blocks
    .flatMap((block) => {
      switch (block.kind) {
        case "big":
          return `${block.value} ${block.unit}`;
        case "hero":
        case "line":
          return block.text;
        case "bars":
          return block.rows.map((row) => `${row.label}: ${row.text}`);
        case "chips":
          return [block.title ?? "", ...block.items];
        case "quote":
          return `${block.text} (${block.by})`;
        case "clock":
          return block.caption;
        case "columns":
          return block.labels.map((label, index) => `${label}: ${block.values[index]}`);
      }
    })
    .join(". ");

export function SlideCanvas({ slide, lang, footer, clock, scale = 1, className }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");

    if (!ctx) return;

    let frame = 0;
    const paint = () => {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawSlide(ctx, slide, clock ? clock() : SETTLED, lang, footer);

      if (clock) frame = requestAnimationFrame(paint);
    };

    paint();

    return () => cancelAnimationFrame(frame);
  }, [slide, lang, footer, clock, scale]);

  return (
    <canvas
      ref={ref}
      width={WIDTH * scale}
      height={HEIGHT * scale}
      role="img"
      aria-label={`${slide.kicker}. ${slide.title}. ${words(slide)}`}
      className={cn("block", className)}
    />
  );
}
