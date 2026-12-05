import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import uz from "../../messages/uz.json";
import { LOCALE_COOKIE, resolveLocale, type Locale } from "./config";

type Messages = Record<string, unknown>;

/** Tarjimada yo'q kalitlar `uz` dan olinadi (sahifa bo'sh qolmasin); qaysilari yo'qligini `npm run i18n:check` ko'rsatadi. */
function withFallback(base: Messages, over: Messages): Messages {
  const out: Messages = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = base[k];
    out[k] = v && typeof v === "object" && b && typeof b === "object" ? withFallback(b as Messages, v as Messages) : v;
  }
  return out;
}

const LOADERS: Record<Exclude<Locale, "uz">, () => Promise<{ default: Messages }>> = {
  "uz-Cyrl": () => import("../../messages/uz-Cyrl.json"),
  ru: () => import("../../messages/ru.json"),
  en: () => import("../../messages/en.json"),
};

export default getRequestConfig(async () => {
  const [store, h] = await Promise.all([cookies(), headers()]);
  const locale = resolveLocale(store.get(LOCALE_COOKIE)?.value, h.get("accept-language"));
  const messages = locale === "uz" ? (uz as Messages) : withFallback(uz as Messages, (await LOADERS[locale]()).default);
  return { locale, messages, timeZone: "Asia/Tashkent" };
});
