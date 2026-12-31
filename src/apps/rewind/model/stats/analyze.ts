/** Everything the story tells, counted in one pass over the messages of one period. */
import type { Message, MessageKind, Period } from "../types";
import { bump, emojiIn, isTelling, laughsIn, signatureWords, tokens, top, type Count } from "./words";

export const DAY = 86_400_000;
/** This long without a message and the next one starts a new conversation. */
const NEW_TALK = 6 * 3_600_000;

export type Person = {
  name: string;
  messages: number;
  words: number;
  /** Conversations this person opened. */
  starts: number;
  /** Conversations where nobody answered this person's last message. */
  lastWords: number;
  /** Median minutes before answering someone else. Null with too few answers to say. */
  replyMinutes: number | null;
  night: number;
  laughs: number;
  questions: number;
  voice: number;
  voiceSeconds: number;
  /** Times they sent three or more messages before anyone answered. */
  bursts: number;
  signature: Count[];
  emoji: Count[];
};

export type Stats = {
  messages: number;
  words: number;
  activeDays: number;
  days: number;
  from: number;
  to: number;
  people: Person[];
  kinds: Partial<Record<MessageKind, number>>;
  voiceSeconds: number;
  busiest: { day: number; count: number };
  streak: { days: number; from: number; to: number };
  silence: { ms: number; from: number; to: number; breaker: string } | null;
  hours: number[];
  weekdays: number[];
  /** Twelve months for one year, or one bar per year for all time. */
  timeline: Array<{ label: number; count: number }>;
  topWords: Count[];
  topEmoji: Count[];
  first: Message;
  longest: Message | null;
  previous: { year: number; messages: number } | null;
};

type Tally = Omit<Person, "replyMinutes" | "signature" | "emoji"> & {
  waits: number[];
  wordMap: Map<string, number>;
  emojiMap: Map<string, number>;
};

const newTally = (name: string): Tally => ({
  name,
  messages: 0,
  words: 0,
  starts: 0,
  lastWords: 0,
  night: 0,
  laughs: 0,
  questions: 0,
  voice: 0,
  voiceSeconds: 0,
  bursts: 0,
  waits: [],
  wordMap: new Map(),
  emojiMap: new Map(),
});

const median = (values: number[]) => {
  if (values.length < 5) return null;

  const sorted = [...values].sort((left, right) => left - right);

  return sorted[Math.floor(sorted.length / 2)];
};

export const yearOf = (at: number) => new Date(at).getUTCFullYear();

export const yearsIn = (messages: Message[]) =>
  [...new Set(messages.map((message) => yearOf(message.at)))].sort((left, right) => right - left);

export const inPeriod = (messages: Message[], period: Period) =>
  period === "all" ? messages : messages.filter((message) => yearOf(message.at) === period);

/** `messages` is the whole chat, oldest first. Null when the period has nothing. */
export function analyze(messages: Message[], period: Period): Stats | null {
  const slice = inPeriod(messages, period);

  if (slice.length === 0) return null;

  const people = new Map<string, Tally>();
  const days = new Map<number, number>();
  const kinds: Stats["kinds"] = {};
  const hours = Array<number>(24).fill(0);
  const weekdays = Array<number>(7).fill(0);
  const timeline = new Map<number, number>();
  const words = new Map<string, number>();
  const emoji = new Map<string, number>();
  let wordCount = 0;
  let longest: Message | null = null;
  let silence: Stats["silence"] = null;
  let run = 0;

  if (period !== "all") {
    for (let month = 0; month < 12; month += 1) timeline.set(month, 0);
  }

  for (let index = 0; index < slice.length; index += 1) {
    const message = slice[index];
    const before = slice[index - 1];
    const after = slice[index + 1];
    const date = new Date(message.at);
    const person = people.get(message.author) ?? newTally(message.author);

    people.set(message.author, person);
    person.messages += 1;
    bump(days, Math.floor(message.at / DAY));
    bump(timeline, period === "all" ? date.getUTCFullYear() : date.getUTCMonth());
    hours[date.getUTCHours()] += 1;
    weekdays[(date.getUTCDay() + 6) % 7] += 1;
    kinds[message.kind] = (kinds[message.kind] ?? 0) + 1;

    if (date.getUTCHours() < 5) person.night += 1;
    if (message.kind === "voice") person.voice += 1;
    if (message.seconds) person.voiceSeconds += message.seconds;

    const gap = before ? message.at - before.at : Infinity;

    if (gap >= NEW_TALK) person.starts += 1;
    if (!after || after.at - message.at >= NEW_TALK) person.lastWords += 1;
    if (before && (!silence || gap > silence.ms)) {
      silence = { ms: gap, from: before.at, to: message.at, breaker: message.author };
    }

    const sameRun = before?.author === message.author && gap < NEW_TALK;

    run = sameRun ? run + 1 : 1;
    if (run === 3) person.bursts += 1;
    if (before && !sameRun && before.author !== message.author && gap < NEW_TALK * 2) {
      person.waits.push(gap / 60_000);
    }

    // Forwards are somebody else's words.
    if (message.forwarded || !message.text) continue;

    const said = tokens(message.text);

    person.words += said.length;
    wordCount += said.length;
    if (laughsIn(message.text, said)) person.laughs += 1;
    if (message.text.includes("?")) person.questions += 1;
    if (!longest || message.text.length > longest.text.length) longest = message;

    for (const word of said) {
      if (isTelling(word)) {
        bump(words, word);
        bump(person.wordMap, word);
      }
    }

    for (const symbol of emojiIn(message.text)) {
      bump(emoji, symbol);
      bump(person.emojiMap, symbol);
    }
  }

  const activeDays = [...days.keys()].sort((left, right) => left - right);
  let busiest = { day: activeDays[0], count: 0 };
  let streak = { days: 0, from: activeDays[0], to: activeDays[0] };
  let start = activeDays[0];

  activeDays.forEach((day, index) => {
    const count = days.get(day) ?? 0;

    if (count > busiest.count) busiest = { day, count };
    if (day - activeDays[index - 1] !== 1) start = day;
    if (day - start + 1 > streak.days) streak = { days: day - start + 1, from: start, to: day };
  });

  const earlier = period === "all" ? 0 : inPeriod(messages, period - 1).length;

  return {
    messages: slice.length,
    words: wordCount,
    activeDays: activeDays.length,
    days: activeDays[activeDays.length - 1] - activeDays[0] + 1,
    from: slice[0].at,
    to: slice[slice.length - 1].at,
    people: [...people.values()]
      .sort((left, right) => right.messages - left.messages)
      .map(({ waits, wordMap, emojiMap, ...person }) => ({
        ...person,
        replyMinutes: median(waits),
        signature: signatureWords(wordMap, words, 5),
        emoji: top(emojiMap, 3),
      })),
    kinds,
    voiceSeconds: [...people.values()].reduce((sum, person) => sum + person.voiceSeconds, 0),
    busiest: { day: busiest.day * DAY, count: busiest.count },
    streak: { days: streak.days, from: streak.from * DAY, to: streak.to * DAY },
    silence,
    hours,
    weekdays,
    timeline: [...timeline].sort(([left], [right]) => left - right).map(([label, count]) => ({ label, count })),
    topWords: top(words, 8),
    topEmoji: top(emoji, 5),
    first: slice[0],
    longest,
    previous: earlier > 0 && period !== "all" ? { year: period - 1, messages: earlier } : null,
  };
}
