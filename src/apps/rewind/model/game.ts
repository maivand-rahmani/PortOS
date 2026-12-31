/** "Who wrote this?": real messages from the chat, a few names to choose from. */
import { hasLink, isTelling, tokens } from "./stats/words";
import type { Message } from "./types";

export type Question = { text: string; at: number; answer: string; choices: string[] };

const shuffle = <T>(items: T[], random: () => number) => {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));

    [copy[index], copy[other]] = [copy[other], copy[index]];
  }

  return copy;
};

/** A message that gives its author away only to someone who knows them. */
function isFair(message: Message, names: string[]) {
  const { text } = message;

  if (message.kind !== "text" || message.forwarded || text.length < 12 || text.length > 180) return false;
  if (hasLink(text) || /[\d@]{5,}|@\w/.test(text)) return false;

  const words = tokens(text);

  return words.length >= 3 && words.some(isTelling) && !words.some((word) => names.includes(word));
}

export function makeQuestions(messages: Message[], size: number, random: () => number = Math.random): Question[] {
  const counts = new Map<string, number>();

  messages.forEach((message) => counts.set(message.author, (counts.get(message.author) ?? 0) + 1));

  // People who barely wrote would be impossible to guess.
  const players = [...counts]
    .filter(([name, count]) => name !== "?" && count >= Math.min(20, messages.length / 20))
    .map(([name]) => name);

  if (players.length < 2) return [];

  const names = players.flatMap((name) => tokens(name));
  const pools = players.map((name) =>
    shuffle(
      messages.filter((message) => message.author === name && isFair(message, names)),
      random,
    ),
  );
  const picked: Message[] = [];
  const seen = new Set<string>();

  // Take turns, so that the loudest person isn't always the answer.
  while (picked.length < size && pools.some((pool) => pool.length > 0)) {
    for (const pool of shuffle(pools, random)) {
      const message = pool.pop();

      if (message && picked.length < size && !seen.has(message.text.toLowerCase())) {
        seen.add(message.text.toLowerCase());
        picked.push(message);
      }
    }
  }

  return shuffle(picked, random).map((message) => ({
    text: message.text,
    at: message.at,
    answer: message.author,
    choices: shuffle(
      [
        message.author,
        ...shuffle(
          players.filter((name) => name !== message.author),
          random,
        ).slice(0, 3),
      ],
      random,
    ),
  }));
}
