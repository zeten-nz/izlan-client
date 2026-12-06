"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { LOCALE_COOKIE, LOCALE_NAMES, LOCALES, type Locale } from "./config";

/** Til tanlagich: til nomi o'z tilida (bayroq emas). Tanlov cookie'da 1 yil saqlanadi, sahifa server'dan qayta chiziladi. */
/** `compact` — tor joy (desktop yon menyu): sarlavha kichik, izoh va ✓ belgisi yo'q (tanlangani ramka bilan ko'rinadi). */

/** Tanlov 1 yilga cookie'da saqlanadi; server keyingi so'rovda shu tilda chizadi. */
function saveLocale(l: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}

export function LocaleSwitcher({ className, compact }: { className?: string; compact?: boolean }) {
  const t = useTranslations("lang");
  const current = useLocale() as Locale;
  const router = useRouter();
  const [pending, start] = useTransition();

  function choose(l: Locale) {
    if (l === current) return;
    saveLocale(l);
    start(() => router.refresh());
  }

  return (
    <div className={className}>
      <p className={cn("mb-2 font-semibold", compact ? "px-1 text-caption text-fg-muted" : "text-small text-fg")}>{t("title")}</p>
      <div role="radiogroup" aria-label={t("choose")} className={cn("grid grid-cols-2 gap-2", pending && "opacity-60")}>
        {LOCALES.map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={l === current}
            lang={l}
            onClick={() => choose(l)}
            className={cn(
              "flex items-center gap-2 rounded-[12px] font-semibold ring-inset transition-colors",
              compact ? "tap relative h-9 justify-center px-2 text-caption" : "h-11 justify-between px-3 text-small",
              l === current ? "bg-brand-50 text-brand-800 ring-2 ring-brand-500" : "bg-surface ring-1 ring-line hover:bg-surface-2",
            )}
          >
            {LOCALE_NAMES[l]}
            {l === current && !compact && <Icon name="check" size={16} />}
          </button>
        ))}
      </div>
      {!compact && <p className="mt-2 text-caption text-fg-muted">{t("hint")}</p>}
    </div>
  );
}
