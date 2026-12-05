/**
 * Voronka hodisalari (docs/izlan-2.0/08-QISM-7 §7.7). Provayder (GA4 / Yandex Metrika / o'zimizniki) hali tanlanmagan —
 * hodisalar `window.dataLayer` ga yoziladi (GTM/GA4 ulanganda o'zi o'qiydi) va `izlan:track` DOM hodisasi chiqariladi.
 * Shaxsiy ma'lumot (ism, email, telefon) bu yerga YUBORILMAYDI — faqat hodisa nomi va oddiy parametrlar.
 */
export type TrackEvent =
  | "guest_view"
  | "placement_start"
  | "placement_finish"
  | "signup_prompt_shown"
  | "signup_done"
  | "guest_claim"
  | "lead_submit";

type Params = Record<string, string | number | boolean | null | undefined>;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export function track(event: TrackEvent, params: Params = {}) {
  if (typeof window === "undefined") return;
  try {
    (window.dataLayer ??= []).push({ event, ...params });
    window.dispatchEvent(new CustomEvent("izlan:track", { detail: { event, ...params } }));
    if (process.env.NODE_ENV === "development") console.debug("[track]", event, params);
  } catch {
    // analitika hech qachon foydalanuvchi oqimini buzmasin
  }
}
