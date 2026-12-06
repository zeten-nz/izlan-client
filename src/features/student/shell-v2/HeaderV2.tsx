"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Avatar, Skeleton, StatPill } from "@/components/ui-v2";
import { Logo } from "@/components/brand/Logo";
import { ROUTES } from "@/config/routes";
import { GuestLoginButtons } from "./guest";
import { GUEST_ROUTES } from "./nav";
import { fmt, useShellSummary } from "./useShellSummary";

export function Wordmark() {
  return (
    <>
      <span className="text-[22px] font-extrabold tracking-tight text-fg max:hidden">
        izlan<span className="text-brand-600">.</span>
      </span>
      {/* Maksimalizm (M3.1): brutalist lupa-logo */}
      <Logo className="hidden max:inline-flex [&_img]:h-9" />
    </>
  );
}

/** Streak · tangalar · avatar. Ma'lumot kelguncha — skeleton (joy sakramasin). */
export function UserStats({ showCoinsAlways }: { showCoinsAlways?: boolean }) {
  const s = useShellSummary();
  const t = useTranslations("shell");
  if (!s) {
    return (
      <div className="flex items-center gap-2" aria-hidden>
        <Skeleton className="h-9 w-14 rounded-full" />
        <Skeleton className="h-9 w-20 rounded-full" />
        <Skeleton className="size-9 rounded-full" />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      {s.streak !== null && <StatPill icon="streak" value={s.streak} label={t("streak", { n: s.streak })} tone="streak" />}
      <StatPill
        icon="coins"
        value={fmt(s.coins)}
        label={t("coins", { n: s.coins })}
        tone="coin"
        className={showCoinsAlways ? undefined : "hidden min-[360px]:inline-flex"}
      />
      <Link href={`${ROUTES.student}/account`} aria-label={t("profile")} className="tap relative rounded-full">
        <Avatar name={s.initials} size={36} />
      </Link>
    </div>
  );
}

/** Mobil/planshet sarlavhasi (lg dan past). Desktop'da logo yon menyuda, ko'rsatkichlar kontent tepasida. */
export function HeaderV2({ guest = false }: { guest?: boolean }) {
  const t = useTranslations("nav");
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur lg:hidden max:border-b-[3px] max:border-fg max:bg-surface max:backdrop-blur-none">
      <div className="mx-auto flex h-14 max-w-[720px] items-center justify-between gap-3 px-4">
        <Link href={guest ? GUEST_ROUTES.home : ROUTES.student} aria-label={t("homeAria")} className="inline-flex min-h-11 items-center">
          <Wordmark />
        </Link>
        {guest ? <GuestLoginButtons compact /> : <UserStats />}
      </div>
    </header>
  );
}
