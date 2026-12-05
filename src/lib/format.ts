import { DEFAULT_LOCALE, INTL_TAG, isLocale } from "@/i18n/config";

/**
 * Tilga mos son formati (docs/izlan-2.0/09-QISM-8 §8.6): 12 500 (uz/ru), 12,500 (en).
 * Komponentlarda: `formatNumber(n, useLocale())` yoki server'da `await getLocale()`.
 */
export function formatNumber(n: number, locale: string = DEFAULT_LOCALE): string {
  const tag = INTL_TAG[isLocale(locale) ? locale : DEFAULT_LOCALE];
  return new Intl.NumberFormat(tag, { maximumFractionDigits: 0 }).format(n);
}
