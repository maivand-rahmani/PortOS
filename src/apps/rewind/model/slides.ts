/** The story as data. The canvas draws it, on screen and into the saved cards alike. */
import { date, duration, monthLong, monthShort, number, plural } from "./format";
import { DAY, type Person, type Stats } from "./stats/analyze";
import type { Lang, Period } from "./types";

export type Row = { label: string; value: number; text: string };

export type Block =
  | { kind: "big"; value: number; unit: string }
  | { kind: "hero"; text: string }
  | { kind: "line"; text: string; dim?: boolean }
  | { kind: "bars"; rows: Row[] }
  | { kind: "columns"; values: number[]; labels: string[] }
  | { kind: "clock"; hours: number[]; caption: string }
  | { kind: "chips"; title?: string; items: string[] }
  | { kind: "quote"; text: string; by: string };

/** Two background colours and one bright one. */
export type Theme = [string, string, string];

export type Slide = { id: string; theme: Theme; kicker: string; title: string; blocks: Block[] };

const THEMES: Record<string, Theme> = {
  violet: ["#1b0b3b", "#5b21b6", "#f0abfc"],
  ember: ["#2a0a10", "#be123c", "#fdba74"],
  ocean: ["#03182b", "#0369a1", "#67e8f9"],
  forest: ["#04201a", "#047857", "#bef264"],
  night: ["#05061a", "#312e81", "#a5b4fc"],
  sun: ["#2b1503", "#c2410c", "#fde047"],
  rose: ["#2b0720", "#a21caf", "#fda4af"],
};

const share = (part: number, whole: number) => `${Math.round((part / Math.max(whole, 1)) * 100)}%`;

export function makeSlides(stats: Stats, chatTitle: string, period: Period, lang: Lang): Slide[] {
  const t = (ru: string, en: string) => (lang === "ru" ? ru : en);
  const count = (value: number, ru: [string, string, string], en: [string, string]) =>
    `${number(lang, value)} ${plural(lang, value, ru, en)}`;
  const messagesWord = (value: number) => count(value, ["сообщение", "сообщения", "сообщений"], ["message", "messages"]);
  const daysWord = (value: number) => count(value, ["день", "дня", "дней"], ["day", "days"]);
  const kicker = period === "all" ? t("За всё время", "All time") : String(period);
  const people = stats.people.slice(0, 5);
  const group = stats.people.length > 2;
  const slides: Slide[] = [];
  const add = (id: string, theme: keyof typeof THEMES, title: string, blocks: Block[]) =>
    slides.push({ id, theme: THEMES[theme], kicker, title, blocks });
  const rank = (value: (person: Person) => number, text: (person: Person) => string) =>
    [...people]
      .sort((left, right) => value(right) - value(left))
      .map((person) => ({ label: person.name, value: value(person), text: text(person) }));
  const total = (value: (person: Person) => number) => stats.people.reduce((sum, person) => sum + value(person), 0);

  add("intro", "violet", chatTitle || people.map((person) => person.name).slice(0, 3).join(" · "), [
    { kind: "hero", text: period === "all" ? t("Вся ваша переписка", "Your whole story") : t("Ваш год в переписке", "Your year in chat") },
    { kind: "line", text: `${date(lang, stats.from)} — ${date(lang, stats.to)}`, dim: true },
    {
      kind: "chips",
      items: [...people.map((person) => person.name), ...(stats.people.length > 5 ? [`+${stats.people.length - 5}`] : [])],
    },
  ]);

  const volume: Block[] = [
    { kind: "big", value: stats.messages, unit: plural(lang, stats.messages, ["сообщение", "сообщения", "сообщений"], ["message", "messages"]) },
    { kind: "line", text: count(stats.words, ["слово", "слова", "слов"], ["word", "words"]) },
    {
      kind: "line",
      text: t(
        `Вы общались ${daysWord(stats.activeDays)} из ${number(lang, stats.days)}`,
        `You talked on ${daysWord(stats.activeDays)} out of ${number(lang, stats.days)}`,
      ),
      dim: true,
    },
  ];
  const books = Math.round(stats.words / 60_000);

  if (books >= 1) {
    volume.push({
      kind: "line",
      text: t(
        `Это примерно ${count(books, ["роман", "романа", "романов"], ["", ""])}`,
        `That's about ${count(books, ["", "", ""], ["novel", "novels"])}`,
      ),
    });
  }

  if (stats.previous) {
    const change = Math.round((stats.messages / stats.previous.messages - 1) * 100);

    volume.push({
      kind: "line",
      text: t(`${change >= 0 ? "+" : ""}${change}% к ${stats.previous.year} году`, `${change >= 0 ? "+" : ""}${change}% on ${stats.previous.year}`),
      dim: true,
    });
  }

  add("volume", "ember", t("Сколько вы написали", "How much you wrote"), volume);

  if (stats.people.length > 1) {
    add("share", "ocean", group ? t("Кто тут главный болтун", "Who talks the most") : t("Кто пишет больше", "Who writes more"), [
      { kind: "bars", rows: rank((person) => person.messages, (person) => share(person.messages, stats.messages)) },
    ]);

    const starts = total((person) => person.starts);

    add("starts", "forest", t("Кто пишет первым", "Who texts first"), [
      { kind: "bars", rows: rank((person) => person.starts, (person) => share(person.starts, starts)) },
      {
        kind: "line",
        text: t(
          `${count(starts, ["разговор начат", "разговора начато", "разговоров начато"], ["", ""])} после долгого молчания`,
          `${count(starts, ["", "", ""], ["conversation", "conversations"])} started after a long quiet`,
        ),
        dim: true,
      },
    ]);

    const answering = people.filter((person) => person.replyMinutes !== null);

    if (answering.length > 1) {
      const slow = [...answering].sort((left, right) => right.replyMinutes! - left.replyMinutes!);

      add("replies", "sun", t("Кого приходится ждать", "Who keeps you waiting"), [
        {
          kind: "bars",
          rows: slow.map((person) => ({
            label: person.name,
            value: Math.max(person.replyMinutes!, 0.5),
            text: duration(lang, person.replyMinutes!),
          })),
        },
        { kind: "line", text: t("Обычное время до ответа", "Typical time to answer"), dim: true },
        { kind: "line", text: t(`Быстрее всех: ${slow.at(-1)!.name}`, `Quickest: ${slow.at(-1)!.name}`) },
      ]);
    }

    const ignored = rank((person) => person.lastWords, (person) => number(lang, person.lastWords));
    const bursts = rank((person) => person.bursts, (person) => number(lang, person.bursts))[0];

    add("ignored", "night", t("Кому не ответили", "Who got left hanging"), [
      { kind: "bars", rows: ignored },
      { kind: "line", text: t("Сообщения, после которых наступала тишина", "Messages that were met with silence"), dim: true },
      ...(bursts.value > 0
        ? [
            {
              kind: "line" as const,
              text: t(
                `Очередями по 3+ чаще всех пишет ${bursts.label}: ${count(bursts.value, ["раз", "раза", "раз"], ["", ""])}`,
                `Most triple texts: ${bursts.label}, ${count(bursts.value, ["", "", ""], ["time", "times"])}`,
              ),
            },
          ]
        : []),
    ]);
  }

  const peak = stats.timeline.reduce((best, entry) => (entry.count > best.count ? entry : best), stats.timeline[0]);

  if (stats.timeline.length > 1) {
    add(
      "timeline",
      "rose",
      period === "all" ? t("Как всё менялось", "How it changed") : t("Ваш год по месяцам", "Month by month"),
      [
        {
          kind: "columns",
          values: stats.timeline.map((entry) => entry.count),
          labels: stats.timeline.map((entry) =>
            period === "all" ? `’${String(entry.label).slice(2)}` : monthShort(lang, entry.label),
          ),
        },
        {
          kind: "line",
          text: t(
            `Самый разговорчивый: ${period === "all" ? `${peak.label} год` : monthLong(lang, peak.label)}`,
            `Chattiest: ${period === "all" ? peak.label : monthLong(lang, peak.label)}`,
          ),
        },
        { kind: "line", text: messagesWord(peak.count), dim: true },
      ],
    );
  }

  add("busiest", "sun", t("Самый безумный день", "Your wildest day"), [
    { kind: "hero", text: date(lang, stats.busiest.day, period === "all") },
    { kind: "big", value: stats.busiest.count, unit: plural(lang, stats.busiest.count, ["сообщение", "сообщения", "сообщений"], ["message", "messages"]) },
  ]);

  const quiet = stats.silence && stats.silence.ms >= DAY ? stats.silence : null;

  add("streak", "forest", t("Без перерыва", "Not a day missed"), [
    { kind: "big", value: stats.streak.days, unit: `${plural(lang, stats.streak.days, ["день", "дня", "дней"], ["day", "days"])} ${t("подряд", "in a row")}` },
    { kind: "line", text: `${date(lang, stats.streak.from, period === "all")} — ${date(lang, stats.streak.to, period === "all")}`, dim: true },
    ...(quiet
      ? [
          {
            kind: "line" as const,
            text: t(
              `Самая долгая пауза: ${daysWord(Math.round(quiet.ms / DAY))}`,
              `Longest silence: ${daysWord(Math.round(quiet.ms / DAY))}`,
            ),
          },
          { kind: "line" as const, text: t(`Первое слово после неё: ${quiet.breaker}`, `${quiet.breaker} broke it`), dim: true },
        ]
      : []),
  ]);

  const owl = rank(
    (person) => (person.messages >= 20 ? person.night / person.messages : 0),
    (person) => share(person.night, person.messages),
  )[0];
  const rush = stats.hours.indexOf(Math.max(...stats.hours));

  add("night", "night", t("Когда вы не спите", "When you're awake"), [
    { kind: "clock", hours: stats.hours, caption: `${String(rush).padStart(2, "0")}:00` },
    { kind: "line", text: t("Самый горячий час", "Your busiest hour"), dim: true },
    ...(owl.value > 0.01
      ? [{ kind: "line" as const, text: t(`Ночная сова: ${owl.label}, ${owl.text} после полуночи`, `Night owl: ${owl.label}, ${owl.text} after midnight`) }]
      : []),
  ]);

  const owners = people.filter((person) => person.signature.length > 0).slice(0, 3);

  if (owners.length > 1) {
    add("signature", "violet", t("Фирменные словечки", "Signature words"), owners.map((person) => ({
      kind: "chips",
      title: person.name,
      items: person.signature.slice(0, 4).map((word) => word.key),
    })));
  }

  const laughs = total((person) => person.laughs);

  if (stats.topWords.length > 2) {
    add("words", "ocean", t("О чём вы говорили", "What you talked about"), [
      { kind: "chips", items: stats.topWords.map((word) => `${word.key} · ${number(lang, word.count)}`) },
      ...(laughs > 0
        ? [{ kind: "line" as const, text: t(`Сообщений со смехом: ${number(lang, laughs)}`, `${messagesWord(laughs)} with laughter`) }]
        : []),
    ]);
  }

  if (stats.topEmoji.length > 0) {
    add("emoji", "rose", t("Ваши эмодзи", "Your emoji"), [
      { kind: "hero", text: stats.topEmoji[0].key },
      { kind: "bars", rows: stats.topEmoji.map((entry) => ({ label: entry.key, value: entry.count, text: number(lang, entry.count) })) },
    ]);
  }

  const { voice = 0, sticker = 0, photo = 0, call = 0 } = stats.kinds;
  const videoNotes = stats.kinds["video-note"] ?? 0;
  const media = [
    { label: t("Голосовые", "Voice"), value: voice },
    { label: t("Кружочки", "Video notes"), value: videoNotes },
    { label: t("Стикеры", "Stickers"), value: sticker },
    { label: t("Фото и медиа", "Photos and media"), value: photo },
    { label: t("Звонки", "Calls"), value: call },
  ]
    .filter((entry) => entry.value > 0)
    .sort((left, right) => right.value - left.value)
    .map((entry) => ({ ...entry, text: number(lang, entry.value) }));

  if (media.length > 0) {
    const talker = rank((person) => person.voice, (person) => number(lang, person.voice))[0];

    add("media", "ember", t("Не только текст", "More than words"), [
      { kind: "bars", rows: media },
      ...(stats.voiceSeconds >= 60
        ? [{ kind: "line" as const, text: t(`${duration(lang, stats.voiceSeconds / 60)} голоса и кружочков`, `${duration(lang, stats.voiceSeconds / 60)} of voice and video notes`) }]
        : []),
      ...(talker.value > 0
        ? [{ kind: "line" as const, text: t(`Главный по голосовым: ${talker.label}`, `Voice champion: ${talker.label}`), dim: true }]
        : []),
    ]);
  }

  if (stats.first.text) {
    add("first", "violet", t("С чего всё началось", "How it started"), [
      { kind: "quote", text: stats.first.text, by: `${stats.first.author}, ${date(lang, stats.first.at)}` },
    ]);
  }

  add("summary", "ocean", t("Итоги", "The recap"), [
    { kind: "big", value: stats.messages, unit: plural(lang, stats.messages, ["сообщение", "сообщения", "сообщений"], ["message", "messages"]) },
    { kind: "line", text: t(`Самый безумный день: ${date(lang, stats.busiest.day, period === "all")}`, `Wildest day: ${date(lang, stats.busiest.day, period === "all")}`) },
    { kind: "line", text: t(`Дней подряд: ${stats.streak.days}`, `Longest streak: ${daysWord(stats.streak.days)}`) },
    ...(stats.topWords[0] ? [{ kind: "line" as const, text: t(`Главное слово: ${stats.topWords[0].key}`, `Top word: ${stats.topWords[0].key}`) }] : []),
    ...(stats.topEmoji[0] ? [{ kind: "line" as const, text: t(`Эмодзи: ${stats.topEmoji[0].key}`, `Top emoji: ${stats.topEmoji[0].key}`) }] : []),
    { kind: "chips", items: people.map((person) => `${person.name} · ${share(person.messages, stats.messages)}`) },
  ]);

  return slides;
}
