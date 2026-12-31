"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Pause, Play, Share, X } from "lucide-react";

import type { Slide } from "../model/slides";
import type { Strings } from "../model/strings";
import type { Lang } from "../model/types";
import { saveCard } from "./canvas/save-card";
import { SlideCanvas } from "./canvas/slide-canvas";
import { useStory } from "./use-story";

type Props = {
  slides: Slide[];
  lang: Lang;
  text: Strings;
  footer: string;
  isTouch: boolean;
  isActive: boolean;
  onClose: () => void;
  onEnd: () => void;
};

const control =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/85 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white";

export function Story({ slides, lang, text, footer, isTouch, isActive, onClose, onEnd }: Props) {
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [failed, setFailed] = useState(false);
  const pressedAt = useRef(0);
  const root = useRef<HTMLDivElement | null>(null);
  const { index, go, clock, bar } = useStory(slides.length, isActive && !paused && !held, onEnd);
  const slide = slides[index];

  useEffect(() => {
    root.current?.focus();
  }, []);

  const save = () => {
    setPaused(true);
    setFailed(false);
    saveCard(slide, lang, footer, isTouch).catch(() => setFailed(true));
  };

  /** A tap turns the page; holding only pauses. */
  const zone = (step: number, label: string, className: string) => (
    <button
      type="button"
      aria-label={label}
      className={`absolute inset-y-0 touch-none select-none focus-visible:outline-2 focus-visible:outline-white ${className}`}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={() => {
        pressedAt.current = performance.now();
        setHeld(true);
      }}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onPointerLeave={() => setHeld(false)}
      onClick={(event) => {
        // A click from the keyboard has no press before it.
        if (event.detail === 0 || performance.now() - pressedAt.current < 350) go(step);
      }}
    />
  );

  return (
    <div
      ref={root}
      tabIndex={-1}
      className="flex h-full flex-col outline-none"
      style={{ background: slide.theme[0] }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(1);
        else if (event.key === "ArrowLeft") go(-1);
        else if (event.key === "Escape") onClose();
        else if (event.key === " " && event.target === root.current) setPaused((value) => !value);
        else return;

        event.preventDefault();
      }}
    >
      <div data-window-drag className="shrink-0 px-3 pt-9 @max-xl:pt-2">
        <div className="mx-auto flex max-w-md gap-1" aria-hidden="true">
          {slides.map((entry, position) => (
            <span key={entry.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
              <span
                ref={position === index ? bar : undefined}
                className="block h-full bg-white"
                style={position === index ? undefined : { width: position < index ? "100%" : "0%" }}
              />
            </span>
          ))}
        </div>
        <div className="mx-auto flex max-w-md items-center justify-between">
          <button type="button" className={control} aria-label={text.close} onClick={onClose}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="flex-1" />
          <button
            type="button"
            className={control}
            aria-label={paused ? text.play : text.pause}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? <Play className="h-5 w-5" aria-hidden="true" /> : <Pause className="h-5 w-5" aria-hidden="true" />}
          </button>
          <button type="button" className={control} aria-label={text.save} title={text.save} onClick={save}>
            {isTouch ? <Share className="h-5 w-5" aria-hidden="true" /> : <Download className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
        {failed && (
          <p role="alert" className="text-center text-white">
            {text.saveFailed}
          </p>
        )}
      </div>
      <div className="relative min-h-0 flex-1">
        {/* The key restarts the drawing for each slide. */}
        <div className="absolute inset-x-3 bottom-3 top-0 flex items-center justify-center">
          <SlideCanvas
            key={slide.id}
            slide={slide}
            lang={lang}
            footer={footer}
            clock={clock}
            className="h-auto max-h-full w-auto max-w-full rounded-3xl"
          />
        </div>
        {zone(-1, text.previous, "left-0 w-1/3")}
        {zone(1, text.next, "right-0 w-2/3")}
      </div>
    </div>
  );
}
