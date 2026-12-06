"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { UI_V2 } from "@/config/flags";
import { cn } from "@/lib/cn";

/**
 * Dizayn tanlash: "Standart" (Izlan 2.0, UI_V2=1 build) va "Maksimalizm" (avvalgi brutalist, UI_V2=0 build).
 * Ikkala ko'rinish — bitta branch'ning ikki build'i, alohida jarayonlarda. Nginx `izlan_ui` cookie'siga qarab
 * so'rovni kerakli jarayonga yuboradi (`max` → maksimalizm, boshqa har qanday qiymat → standart).
 * Shuning uchun tanlovdan keyin sahifa to'liq qayta yuklanadi (boshqa build'ning JS/CSS'i kerak).
 * Lokal dev'da nginx yo'q — cookie yoziladi, lekin ko'rinish NEXT_PUBLIC_UI_V2 bo'yicha qoladi.
 */
export const UI_COOKIE = "izlan_ui";
type Ui = "std" | "max";
const CURRENT: Ui = UI_V2 ? "std" : "max";

function saveUi(v: Ui) {
  document.cookie = `${UI_COOKIE}=${v}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
}

type Variant = "default" | "compact" | "classic" | "classic-dark";

export function ThemeSwitch({ className, variant = "default" }: { className?: string; variant?: Variant }) {
  const t = useTranslations("uiTheme");
  const [pending, setPending] = useState<Ui | null>(null);
  const classic = variant === "classic" || variant === "classic-dark";
  const dark = variant === "classic-dark";

  function choose(v: Ui) {
    if (v === CURRENT || pending) return;
    saveUi(v);
    setPending(v);
    location.reload();
  }

  const opts: { id: Ui; label: string; hint: string }[] = [
    { id: "std", label: t("std"), hint: t("stdHint") },
    { id: "max", label: t("max"), hint: t("maxHint") },
  ];

  return (
    <div className={className}>
      <p
        className={cn(
          classic ? cn("label mb-3", dark ? "text-acid" : "") : cn("mb-2 font-semibold", variant === "compact" ? "px-1 text-caption text-fg-muted" : "text-small text-fg"),
        )}
      >
        {t("title")}
      </p>
      <div role="radiogroup" aria-label={t("title")} className={cn("grid grid-cols-2 gap-2", pending && "opacity-60")}>
        {opts.map((o) => {
          const on = o.id === CURRENT;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={!!pending}
              onClick={() => choose(o.id)}
              className={cn(
                "min-h-11 px-3 py-2 text-left transition-colors",
                classic
                  ? cn(
                      "border-[3px] font-semibold",
                      dark
                        ? on
                          ? "border-acid bg-acid text-ink"
                          : "border-paper/40 text-paper hover:border-paper"
                        : on
                          ? "border-ink bg-acid text-ink shadow-[3px_3px_0_0_var(--color-ink)]"
                          : "border-ink bg-white text-ink hover:bg-paper",
                    )
                  : cn(
                      "rounded-[12px] font-semibold ring-inset",
                      variant === "compact" ? "text-caption" : "text-small",
                      on ? "bg-brand-50 text-brand-800 ring-2 ring-brand-500" : "bg-surface ring-1 ring-line hover:bg-surface-2",
                    ),
              )}
            >
              <span className="block">{o.label}</span>
              {variant !== "compact" && (
                <span className={cn("block text-xs font-normal", classic ? (dark && !on ? "text-paper/70" : "text-ink/75") : "text-fg-muted")}>
                  {o.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
