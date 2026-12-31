import type { Lang } from "./types";

const locale = (lang: Lang) => (lang === "ru" ? "ru-RU" : "en-GB");

export const number = (lang: Lang, value: number) => Math.round(value).toLocaleString(locale(lang));

/** Russian needs three forms (1 день, 2 дня, 5 дней), English two. */
export function plural(lang: Lang, value: number, ru: [string, string, string], en: [string, string]) {
  if (lang === "en") return value === 1 ? en[0] : en[1];

  const tens = value % 100;
  const ones = value % 10;

  if (tens >= 11 && tens <= 14) return ru[2];

  return ones === 1 ? ru[0] : ones >= 2 && ones <= 4 ? ru[1] : ru[2];
}

export const date = (lang: Lang, at: number, withYear = true) =>
  new Date(at)
    .toLocaleDateString(locale(lang), {
      day: "numeric",
      month: "long",
      ...(withYear ? { year: "numeric" } : {}),
      timeZone: "UTC",
    })
    .replace(" г.", "");

export const monthShort = (lang: Lang, month: number) =>
  new Date(Date.UTC(2026, month, 1)).toLocaleDateString(locale(lang), { month: "narrow", timeZone: "UTC" });

export const monthLong = (lang: Lang, month: number) =>
  new Date(Date.UTC(2026, month, 1)).toLocaleDateString(locale(lang), { month: "long", timeZone: "UTC" });

export function duration(lang: Lang, minutes: number) {
  const [minute, hour, day] = lang === "ru" ? ["мин", "ч", "дн"] : ["min", "h", "d"];

  if (minutes < 1) return lang === "ru" ? "меньше минуты" : "under a minute";
  if (minutes < 60) return `${Math.round(minutes)} ${minute}`;
  if (minutes < 60 * 24) {
    const rest = Math.round(minutes % 60);

    return `${Math.floor(minutes / 60)} ${hour}${rest ? ` ${rest} ${minute}` : ""}`;
  }

  return `${Math.round(minutes / 60 / 24)} ${day}`;
}
