/** Which screen is showing, and the chat it is about. Held in memory only: nothing is stored. */
import { useCallback, useMemo, useState } from "react";

import { demoChat } from "./demo";
import { parseChats } from "./parse";
import { makeSlides } from "./slides";
import { analyze, inPeriod, yearsIn } from "./stats/analyze";
import { browserLang } from "./strings";
import type { Chat, Lang, Period } from "./types";

export type Screen = "welcome" | "loading" | "chats" | "periods" | "story" | "cards" | "game";

export function useRewind() {
  const [lang, setLang] = useState<Lang>(browserLang);
  const [screen, setScreen] = useState<Screen>("welcome");
  const [chats, setChats] = useState<Chat[]>([]);
  const [chat, setChat] = useState<Chat | null>(null);
  const [period, setPeriod] = useState<Period>("all");
  const [error, setError] = useState<"nothing" | "failed" | null>(null);

  const years = useMemo(
    () => (chat ? yearsIn(chat.messages).map((year) => ({ year, count: inPeriod(chat.messages, year).length })) : []),
    [chat],
  );
  const stats = useMemo(() => (chat ? analyze(chat.messages, period) : null), [chat, period]);
  const slides = useMemo(
    () => (chat && stats ? makeSlides(stats, chat.title, period, lang) : []),
    [chat, stats, period, lang],
  );

  const choose = useCallback((next: Chat) => {
    setChat(next);
    setScreen("periods");
  }, []);

  const open = useCallback(
    async (picked: File[]) => {
      if (picked.length === 0) return;

      setError(null);
      setScreen("loading");
      // Let the spinner paint before a big file keeps the tab busy.
      await new Promise((resolve) => setTimeout(resolve, 60));

      try {
        const files = await Promise.all(
          picked.map(async (file) => ({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) })),
        );
        const found = await parseChats(files);

        setChats(found);

        if (found.length === 0) {
          setError("nothing");
          setScreen("welcome");
        } else if (found.length === 1) {
          choose(found[0]);
        } else {
          setScreen("chats");
        }
      } catch {
        setError("failed");
        setScreen("welcome");
      }
    },
    [choose],
  );

  const openDemo = useCallback(() => {
    const demo = demoChat(new Date().getFullYear());

    setError(null);
    setChats([demo]);
    choose(demo);
  }, [choose]);

  const watch = useCallback((next: Period) => {
    setPeriod(next);
    setScreen("story");
  }, []);

  const reset = useCallback(() => {
    setChat(null);
    setChats([]);
    setScreen("welcome");
  }, []);

  const back = useCallback(() => {
    if (screen === "game") setScreen("cards");
    else if (screen === "story" || screen === "cards") setScreen("periods");
    else if (screen === "periods" && chats.length > 1) setScreen("chats");
    else reset();
  }, [screen, chats.length, reset]);

  return { lang, setLang, screen, setScreen, chats, chat, choose, period, years, slides, error, open, openDemo, watch, back, reset };
}
