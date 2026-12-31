"use client";

import { LoaderCircle } from "lucide-react";

import type { AppComponentProps } from "@/entities/app";
import { useDevice } from "@/processes/os/sdk";
import { useBackHandler, useIsActiveWindow } from "@/processes/os/sdk/windows";

import { number } from "../model/format";
import { strings } from "../model/strings";
import { useRewind } from "../model/use-rewind";
import { Cards } from "./cards";
import { Game } from "./game";
import { Picker } from "./picker";
import { Story } from "./story";
import { Welcome } from "./welcome";

export function RewindApp({ windowId }: AppComponentProps) {
  const rewind = useRewind();
  const { lang, screen, chats, chat, slides, years, period } = rewind;
  const text = strings[lang];
  const { isTouch } = useDevice();
  const isActive = useIsActiveWindow(windowId);
  // On every card, so that whoever receives one can make their own.
  const footer = typeof location === "undefined" ? "Rewind" : `Rewind · ${location.host}/?open=rewind`;

  useBackHandler(windowId, screen !== "welcome" && screen !== "loading", rewind.back);

  return (
    <div className="@container h-full bg-mac-content text-mac-label">
      {screen === "welcome" && (
        <Welcome
          lang={lang}
          text={text}
          error={rewind.error && text[rewind.error]}
          onLang={(next) => rewind.setLang(next === "ru" ? "ru" : "en")}
          onFiles={rewind.open}
          onDemo={rewind.openDemo}
        />
      )}
      {screen === "loading" && (
        <div role="status" className="flex h-full flex-col items-center justify-center gap-3 text-mac-secondary">
          <LoaderCircle className="h-8 w-8 animate-spin" aria-hidden="true" />
          {text.loading}
        </div>
      )}
      {screen === "chats" && (
        <Picker
          title={text.pickChat}
          back={text.back}
          onBack={rewind.back}
          choices={chats.map((entry, index) => ({
            id: String(index),
            label: entry.title || "?",
            detail: number(lang, entry.messages.length),
          }))}
          onPick={(id) => rewind.choose(chats[Number(id)])}
        />
      )}
      {screen === "periods" && chat && (
        <Picker
          title={text.pickPeriod}
          subtitle={`${chat.title ? `${chat.title} · ` : ""}${number(lang, chat.messages.length)} ${text.messages}`}
          back={text.back}
          onBack={rewind.back}
          choices={[
            ...years.map((entry) => ({ id: String(entry.year), label: String(entry.year), detail: number(lang, entry.count) })),
            ...(years.length > 1 ? [{ id: "all", label: text.allTime, detail: number(lang, chat.messages.length) }] : []),
          ]}
          onPick={(id) => rewind.watch(id === "all" ? "all" : Number(id))}
        />
      )}
      {screen === "story" && slides.length > 0 && (
        <Story
          slides={slides}
          lang={lang}
          text={text}
          footer={footer}
          isTouch={isTouch}
          isActive={isActive}
          onClose={rewind.back}
          onEnd={() => rewind.setScreen("cards")}
        />
      )}
      {screen === "cards" && (
        <Cards
          slides={slides}
          lang={lang}
          text={text}
          footer={footer}
          isTouch={isTouch}
          onBack={rewind.back}
          onAgain={() => rewind.setScreen("story")}
          onGame={() => rewind.setScreen("game")}
          onOtherChat={rewind.reset}
        />
      )}
      {screen === "game" && chat && (
        <Game messages={chat.messages} period={period} lang={lang} text={text} onBack={rewind.back} />
      )}
    </div>
  );
}
