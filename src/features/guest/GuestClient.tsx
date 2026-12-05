"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { ROUTES, SECTIONS } from "@/config/routes";
import { useGuest } from "@/features/student/shell-v2/guest";
import { GUEST_ROUTES } from "@/features/student/shell-v2/nav";
import { track } from "@/lib/analytics";
import { readGuestResult, type SavedGuestResult } from "@/lib/guest-placement";
import { cn } from "@/lib/cn";

/**
 * Mehmon Asosiy sahifasi ochilganda: `guest_view` hodisasi va eski landing havolalari (`/#narxlar` va h.k.)
 * `/haqida#...` ga yo'naltiriladi (hash serverga kelmaydi — faqat brauzerda).
 */
export function GuestHomeEffects() {
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash && (Object.values(SECTIONS) as string[]).includes(hash)) {
      window.location.replace(`${GUEST_ROUTES.about}#${hash}`);
      return;
    }
    track("guest_view", { page: "home" });
  }, []);
  return null;
}

const noop = () => () => {};

/** Brauzerda saqlangan mehmon test natijasi (SSR'da null — gidratsiyadan keyin o'qiladi). */
function useSavedResult(): SavedGuestResult | null {
  const raw = useSyncExternalStore(
    noop,
    () => {
      const r = readGuestResult();
      return r ? JSON.stringify(r) : "";
    },
    () => "",
  );
  return raw ? (JSON.parse(raw) as SavedGuestResult) : null;
}

/** Test topshirilgan bo'lsa — hero o'rnida natija va "saqlash" chaqirig'i; aks holda `fallback`. */
export function SavedResultOr({ fallback }: { fallback: ReactNode }) {
  const r = useSavedResult();
  const t = useTranslations("guest.saved");
  const tc = useTranslations("common");
  if (!r) return <>{fallback}</>;
  return (
    <section className="rounded-card bg-fg p-5 text-fg-inverse sm:p-6" data-testid="guest-saved-result">
      <p className="text-small font-semibold text-brand-300">{t("eyebrow")}</p>
      <h1 className="mt-1 text-display">
        {r.directionTitle}: {r.resultCode}
      </h1>
      <p className="mt-2 text-body opacity-80">{t("text", { score: r.scorePct })}</p>
      <div className="mt-5 grid gap-2 sm:flex">
        <Link
          href={ROUTES.register}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-btn bg-brand-300 px-5 text-body font-semibold text-fg transition-transform active:scale-[0.98]"
        >
          {t("save")}
          <Icon name="arrow-right" size={20} />
        </Link>
        <Link href={ROUTES.login} className="inline-flex h-12 items-center justify-center rounded-btn px-5 text-body font-semibold ring-1 ring-inset ring-white/30">
          {tc("login")}
        </Link>
      </div>
    </section>
  );
}

/** Mehmon bosganda "Davom etish uchun kiring" varag'ini ochadigan tugma/qator (sahifadan chiqarmaydi). */
export function GatedRow({ reason, source, icon, title, hint, className }: { reason: string; source: string; icon?: IconName; title: ReactNode; hint?: ReactNode; className?: string }) {
  const { askSignup } = useGuest();
  return (
    <button
      type="button"
      onClick={() => askSignup(reason, source)}
      className={cn("flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors hover:bg-surface-2", className)}
    >
      {icon && (
        <span className="grid size-9 shrink-0 place-items-center rounded-chip bg-surface-2 text-fg-muted">
          <Icon name={icon} size={20} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-body font-medium">{title}</span>
        {hint && <span className="block text-caption text-fg-muted">{hint}</span>}
      </span>
      <Icon name="lock" size={16} className="shrink-0 text-fg-subtle" />
    </button>
  );
}
