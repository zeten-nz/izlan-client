"use client";

import { useSyncExternalStore } from "react";
import { GrammarNotFound } from "@/features/grammar/components/GrammarNotFound";
import { NotFoundV2 } from "./NotFoundV2";

const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
};
const isGrammarPath = () => /^\/grammar(\/|$)/.test(window.location.pathname);

/**
 * Global 404 build'da bir marta (404 status bilan) prerender qilinadi, shuning uchun so'rov yo'lini serverda bilmaydi.
 * proxy.ts noma'lum /grammar/** ni moslanmagan yo'lga rewrite qiladi; brauzerdagi yo'l /grammar bo'lsa —
 * grammatika 404 (darsga qaytish havolasi bilan). usePathname emas: prerender'dagi yo'l bilan hydration farqi bo'lardi.
 */
export function NotFoundSwitch() {
  const grammar = useSyncExternalStore(subscribe, isGrammarPath, () => false);
  return grammar ? <GrammarNotFound standalone /> : <NotFoundV2 />;
}
