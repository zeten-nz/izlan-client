"use client";

import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { UI_V2 } from "@/config/flags";
import { cn } from "@/lib/cn";
import { UI_COOKIE, type UiTheme } from "./ui-theme";

/**
 * Dizayn tanlash: "Standart" (Izlan 2.0) va "Maksimalizm". Mavzu mexanizmi — ./ui-theme.ts (docs/maksimalizm/01-M0).
 * O'tish davri: nginx `izlan_ui=max` ni eski build'ga (UI_V2=0) yuboradi, shuning uchun tanlovdan keyin sahifa qayta yuklanadi.
 * Lokal dev'da (nginx yo'q) "max" — yangi Maksimalizm terisi.
 */
type Ui = UiTheme;

/** Joriy mavzu: eski build (UI_V2=0) — har doim "max"; yangi build — `<html data-theme>` (boot skript qo'ygan). */
function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}
export function useUiTheme(): Ui {
  return useSyncExternalStore(
    subscribe,
    () => (UI_V2 ? (document.documentElement.dataset.theme === "max" ? "max" : "std") : "max"),
    () => (UI_V2 ? "std" : "max"),
  );
}

function saveUi(v: Ui) {
  document.cookie = `${UI_COOKIE}=${v}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
}

type Variant = "default" | "compact" | "classic" | "classic-dark";

export function ThemeSwitch({ className, variant = "default" }: { className?: string; variant?: Variant }) {
  const t = useTranslations("uiTheme");
  const current = useUiTheme();
  const [pending, setPending] = useState<Ui | null>(null);
  const classic = variant === "classic" || variant === "classic-dark";
  const dark = variant === "classic-dark";

  function choose(v: Ui) {
    if (v === current || pending) return;
    saveUi(v);
    setPending(v);
    // M8.4 gacha qayta yuklash shart: server'da "max" hali eski build'ga yo'naltiriladi (nginx)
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
          const on = o.id === current;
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
