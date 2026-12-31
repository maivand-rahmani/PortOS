"use client";

import { useState } from "react";

import { BackButton, Button } from "@/shared/ui/mac";

import type { Slide } from "../model/slides";
import type { Strings } from "../model/strings";
import type { Lang } from "../model/types";
import { saveCard } from "./canvas/save-card";
import { SlideCanvas } from "./canvas/slide-canvas";

type Props = {
  slides: Slide[];
  lang: Lang;
  text: Strings;
  footer: string;
  isTouch: boolean;
  onBack: () => void;
  onAgain: () => void;
  onGame: () => void;
  onOtherChat: () => void;
};

/** The end of the story: play the game, or keep any slide as a picture. */
export function Cards({ slides, lang, text, footer, isTouch, onBack, onAgain, onGame, onOtherChat }: Props) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-5 pb-8 pt-12">
        <BackButton label={text.back} onClick={onBack} />
        <h1 className="text-[24px] font-bold">{text.cards}</h1>
        <p className="text-mac-secondary">{text.cardsHint}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" onClick={onGame}>
            {text.game}
          </Button>
          <Button onClick={onAgain}>{text.again}</Button>
          <Button onClick={onBack}>{text.pickPeriod}</Button>
          <Button onClick={onOtherChat}>{text.otherChat}</Button>
        </div>
        {failed && (
          <p role="alert" className="mt-2 text-status-error">
            {text.saveFailed}
          </p>
        )}
        <ul className="mt-4 grid grid-cols-4 gap-3 @max-xl:grid-cols-2">
          {slides.map((slide) => (
            <li key={slide.id}>
              <button
                type="button"
                aria-label={`${text.save}: ${slide.title}`}
                className="block w-full overflow-hidden rounded-2xl shadow-control focus-visible:outline-2 focus-visible:outline-accent active:brightness-90"
                onClick={() => {
                  setFailed(false);
                  saveCard(slide, lang, footer, isTouch).catch(() => setFailed(true));
                }}
              >
                <SlideCanvas slide={slide} lang={lang} footer={footer} scale={0.3} className="w-full" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
