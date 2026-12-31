/** A made-up chat between made-up friends, to try the app without exporting anything. */
import type { Chat, Message, MessageKind } from "./types";

const PEOPLE = [
  {
    name: "Аня",
    weight: 5,
    night: 0.04,
    lines: [
      "кто сегодня готовит, только честно",
      "я испекла пирог и он даже не сгорел",
      "ахахах ну конечно 😂",
      "смотрите какой закат из окна",
      "напоминаю про пятницу, не теряйтесь",
      "это официально лучший сырник в городе",
      "котик опять спит в духовке, выключенной",
      "обнимаю всех 🥰",
    ],
  },
  {
    name: "Марк",
    weight: 3,
    night: 0.3,
    lines: [
      "короче я придумал гениальный план",
      "не спится, кто тут",
      "лол это слишком хорошо",
      "пицца решает любые вопросы 🍕",
      "завтра точно начну бегать",
      "я опоздаю минут на сорок, это база",
      "посмотрел тот фильм, концовка огонь 🔥",
      "хахаха я не виноват",
    ],
  },
  {
    name: "Sam",
    weight: 2,
    night: 0.08,
    lines: [
      "honestly that sounds amazing",
      "I'm bringing the board games tonight",
      "haha no way 😂",
      "can we do tacos instead?",
      "my train is delayed again, classic",
      "what a legendary evening",
      "coffee first, questions later ☕",
      "miss you all, see you soon",
    ],
  },
];

/** The same chat every time: a small seeded generator. */
function seeded(seed: number) {
  let state = seed;

  return () => {
    state = (state * 48271) % 2147483647;

    return state / 2147483647;
  };
}

export function demoChat(lastYear: number): Chat {
  const random = seeded(7);
  const messages: Message[] = [];
  const total = PEOPLE.reduce((sum, person) => sum + person.weight, 0);
  const pickPerson = () => {
    let roll = random() * total;

    return PEOPLE.find((person) => (roll -= person.weight) < 0) ?? PEOPLE[0];
  };
  const start = Date.UTC(lastYear - 1, 0, 3);
  const days = Math.round((Date.UTC(lastYear, 11, 31) - start) / 86_400_000);

  for (let day = 0; day < days; day += 1) {
    // A summer trip with no messages, one huge party, and a livelier second year.
    if (day > 560 && day < 574) continue;

    const busy = day === 660 ? 230 : Math.floor(random() * (day > 365 ? 16 : 9));
    let person = pickPerson();
    const hour = random() < person.night ? random() * 4 : 9 + random() * 12;
    let at = start + day * 86_400_000 + Math.floor(hour * 3_600_000);

    for (let index = 0; index < busy; index += 1) {
      const roll = random();
      const kind: MessageKind = roll < 0.05 ? "voice" : roll < 0.09 ? "sticker" : roll < 0.13 ? "photo" : "text";

      messages.push({
        author: person.name,
        at,
        kind,
        text: kind === "text" ? person.lines[Math.floor(random() * person.lines.length)] : "",
        ...(kind === "voice" ? { seconds: 5 + Math.floor(random() * 90) } : {}),
      });
      at += Math.floor(20_000 + random() * (busy > 100 ? 120_000 : 1_500_000));
      if (random() < 0.6) person = pickPerson();
    }
  }

  return { title: "Кухонный совет", source: "demo", messages: messages.sort((a, b) => a.at - b.at) };
}
