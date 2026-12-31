/** Words, emoji and laughter in Russian and English chats. */
const STOP = new Set(
  (
    "а без более больше будет будто бы был была были было быть в вам вас вдруг ведь во вот впрочем все всегда всего всех всю вы где да даже два для до другой его ее её если есть еще ещё ж же за зачем здесь и из или им иногда их к как какая какой когда конечно кто куда ли лучше между меня мне много может можно мой моя мы на над надо наконец нас не него нее неё ней нельзя нет ни нибудь никогда ним них ничего но ну о об один он она они опять от перед по под после потом потому почти при про раз разве с сам свою себе себя сегодня сейчас сказал со совсем так такой там тебя тем теперь то тогда того тоже только том тот три тут ты у уж уже хорошо хоть чего чем через что чтоб чтобы чуть эти этого этой этом этот эту я это щас чё чо шо ща мб тд нам наш ваш твой свой очень просто тебе мою моё мое наши кстати вообще типа короче слишком который которая которые потому " +
    "a about above after again all am an and any are as at be because been before being below between both but by can cant could did didnt do does doesnt doing dont down during each few for from further had has have having he her here hers him his how i if im in into is isnt it its ive just me more most my no nor not now of off on once only or other our out over own same she should so some such than that thats the their them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your youre yeah yes ok okay like get got go going know think really well also one gonna wanna u ur"
  ).split(" "),
);

const LAUGH = /^(?:[ах]*(?:ах|ха){2,}[ах]*|[хе]*(?:хе){2,}х?|a*(?:ha){2,}h?|(?:he){2,}|lo+l+|lmao+|rofl|лол+|ржу|ору|кек+)$/;
const LAUGH_EMOJI = /😂|🤣|😹|💀/u;
const LINK = /(?:https?:\/\/|www\.)\S+/gi;
const EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;

export const hasLink = (text: string) => /(?:https?:\/\/|www\.)\S/i.test(text);

export const tokens = (text: string) =>
  text.replace(LINK, " ").toLowerCase().replace(/ё/g, "е").match(/\p{L}+(?:[-'’]\p{L}+)*/gu) ?? [];

export const isLaugh = (word: string) => LAUGH.test(word);

export const laughsIn = (text: string, words: string[]) => LAUGH_EMOJI.test(text) || words.some(isLaugh);

/** Words worth counting: not glue words, not laughter, not one or two letters. */
export const isTelling = (word: string) => word.length > 2 && !STOP.has(word) && !isLaugh(word);

export const emojiIn = (text: string) => (text.match(EMOJI) ?? []).filter((emoji) => !/^[©®™]/.test(emoji));

export type Count = { key: string; count: number };

export const top = (counts: Map<string, number>, size: number): Count[] =>
  [...counts]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, size)
    .map(([key, count]) => ({ key, count }));

export const bump = <K>(counts: Map<K, number>, key: K, by = 1) => counts.set(key, (counts.get(key) ?? 0) + by);

/** The words one person says far more than everyone else does. */
export function signatureWords(own: Map<string, number>, all: Map<string, number>, size: number): Count[] {
  let ownTotal = 0;
  let allTotal = 0;

  own.forEach((count) => (ownTotal += count));
  all.forEach((count) => (allTotal += count));

  const restTotal = Math.max(allTotal - ownTotal, 1);
  const least = Math.max(3, Math.round(ownTotal / 4000));

  return [...own]
    .filter(([, count]) => count >= least)
    .map(([key, count]) => {
      const rest = (all.get(key) ?? count) - count;
      const lift = count / ownTotal / ((rest + 1) / restTotal);

      return { key, count, score: Math.log(lift) * Math.sqrt(count) };
    })
    .filter((word) => word.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, size)
    .map(({ key, count }) => ({ key, count }));
}
