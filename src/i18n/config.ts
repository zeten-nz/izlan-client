/**
 * Izlan 2.0 tillari (docs/izlan-2.0/09-QISM-8). `uz` — manba va standart; `uz-Cyrl` — `uz` dan avtomatik
 * transliteratsiya (scripts/translit.mjs); `ru`, `en` — tarjima (yo'q kalit `uz` ga qaytadi).
 *
 * Til tanlovi (hozircha URL prefikssiz): cookie `izlan_locale` → brauzer `Accept-Language` → `uz`.
 * Prefiksli URL'lar (/ru/..., SEO) — app/[locale] ga ko'chirishni talab qiladi (Cache Components + root params);
 * ustoz ishlari commit qilingach qilinadi. Komponentlar va lug'atlar o'zgarmaydi — faqat request.ts va layout.
 */
export const LOCALES = ["uz", "uz-Cyrl", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "uz";
export const LOCALE_COOKIE = "izlan_locale";

/** Til nomi o'z tilida (bayroq emas). */
export const LOCALE_NAMES: Record<Locale, string> = {
  uz: "O‘zbekcha",
  "uz-Cyrl": "Ўзбекча",
  ru: "Русский",
  en: "English",
};

/** Intl uchun BCP-47 teg (sana/son formatlash). */
export const INTL_TAG: Record<Locale, string> = { uz: "uz-Latn-UZ", "uz-Cyrl": "uz-Cyrl-UZ", ru: "ru-RU", en: "en-US" };

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);

/** Accept-Language → eng mos til (q-qiymatlari tartibida). O'zbek kirill: uz-Cyrl. */
export function fromAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const items = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { tag: tag.trim().toLowerCase(), q: q ? Number(q.trim().slice(2)) || 0 : 1 };
    })
    .filter((x) => x.tag)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of items) {
    if (tag.startsWith("uz")) return tag.includes("cyrl") ? "uz-Cyrl" : "uz";
    if (tag.startsWith("ru")) return "ru";
    if (tag.startsWith("en")) return "en";
  }
  return null;
}

export function resolveLocale(cookie: string | undefined, acceptLanguage: string | null | undefined): Locale {
  if (isLocale(cookie)) return cookie;
  return fromAcceptLanguage(acceptLanguage) ?? DEFAULT_LOCALE;
}
