import { DEFAULT_LOCALE, INTL_TAG, isLocale, type Locale } from "@/i18n/config";

/**
 * Tilga mos son va sana formati (docs/izlan-2.0/09-QISM-8 §8.6).
 *
 * Nega o'zbekcha uchun Intl emas (Qism 10 topilmasi): Chrome/Chromium ICU'sida o'zbek tili ma'lumoti yo'q —
 * brauzerda `toLocaleDateString("uz-Latn-UZ")` → "2027 M01 5", sonlar "1,234,567", hafta kuni "Thu", Node esa
 * "5-yanvar, 2027" / "1 234 567" / "Pay" beradi. Natija: xunuk matn + hydration farqi. Shuning uchun uz / uz-Cyrl
 * qo'lda (deterministik), ru / en — Intl. Vaqt zonasi doim Toshkent (server va brauzer bir xil chiqarsin).
 */
export const TIME_ZONE = "Asia/Tashkent";

const loc = (l: string): Locale => (isLocale(l) ? l : DEFAULT_LOCALE);
const isUz = (l: Locale) => l === "uz" || l === "uz-Cyrl";

const MONTHS: Record<"uz" | "uz-Cyrl", string[]> = {
  uz: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"],
  "uz-Cyrl": ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"],
};
// getUTCDay() tartibida: yakshanba birinchi
const WEEKDAYS: Record<"uz" | "uz-Cyrl", string[]> = {
  uz: ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"],
  "uz-Cyrl": ["Як", "Ду", "Се", "Чо", "Па", "Жу", "Ша"],
};

/** 12 500 (uz/ru), 12,500 (en). */
export function formatNumber(n: number, locale: string = DEFAULT_LOCALE): string {
  const l = loc(locale);
  if (isUz(l)) {
    const s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return n < 0 ? `−${s}` : s;
  }
  return new Intl.NumberFormat(INTL_TAG[l], { maximumFractionDigits: 0 }).format(n);
}

/** Toshkent vaqtidagi qismlar (en-US — har qanday ICU'da bor). */
function parts(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day), hh: p.hour, mm: p.minute };
}

const two = (n: number) => String(n).padStart(2, "0");

/**
 * - `long`: 5-yanvar, 2027 · 5 января 2027 г. · January 5, 2027
 * - `datetime`: 05.01, 15:00 (uz/ru) · 01/05, 03:00 PM (en)
 */
export function formatDate(value: string | Date, locale: string = DEFAULT_LOCALE, style: "long" | "datetime" = "long"): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const l = loc(locale);
  if (isUz(l)) {
    const p = parts(date);
    const months = MONTHS[l as "uz" | "uz-Cyrl"];
    return style === "long" ? `${p.d}-${months[p.m - 1]}, ${p.y}` : `${two(p.d)}.${two(p.m)}, ${p.hh}:${p.mm}`;
  }
  const opts: Intl.DateTimeFormatOptions =
    style === "long" ? { day: "numeric", month: "long", year: "numeric" } : { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" };
  return new Intl.DateTimeFormat(INTL_TAG[l], { ...opts, timeZone: TIME_ZONE }).format(date);
}

/** Qisqa hafta kuni sanasi "YYYY-MM-DD" bo'yicha (vaqt zonasiz kun): Du, Se … · пн, вт … · Mon, Tue … */
export function formatWeekday(isoDay: string, locale: string = DEFAULT_LOCALE): string {
  const date = new Date(`${isoDay}T12:00:00Z`);
  const l = loc(locale);
  if (isUz(l)) return WEEKDAYS[l as "uz" | "uz-Cyrl"][date.getUTCDay()];
  return new Intl.DateTimeFormat(INTL_TAG[l], { weekday: "short", timeZone: "UTC" }).format(date);
}
