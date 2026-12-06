"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Spot } from "@/components/illustrations/Spot";
import { Button } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import { Wordmark } from "@/features/student/shell-v2/HeaderV2";
import { GUEST_ROUTES } from "@/features/student/shell-v2/nav";

/**
 * 404 — Izlan 2.0 ko'rinishi (docs/maksimalizm/06-M5): sokin sarlavha + illyustratsiya + ikki yo'l.
 * Maksimalizmda ui-v2 `max:` variantlari va umumiy qoidalar orqali jasur ko'rinadi.
 */
export function NotFoundV2() {
  const t = useTranslations("notFound");
  return (
    <div className="v2-root flex min-h-dvh flex-col bg-canvas font-v2 text-fg">
      <header className="mx-auto flex w-full max-w-[1040px] items-center px-4 py-4 sm:px-6">
        <Link href={ROUTES.home} aria-label="Izlan" className="inline-flex min-h-11 items-center">
          <Wordmark />
        </Link>
      </header>
      <main id="main" className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:items-center">
        <section className="rounded-card w-full max-w-[480px] bg-surface p-6 text-center shadow-card ring-1 ring-inset ring-line/70 sm:p-8">
          <Spot name="search" size={140} className="mx-auto" />
          <p className="mt-2 text-small font-semibold text-brand-700 max:max-label max:text-fg">{t("err")}</p>
          <h1 className="mt-1 text-h1">{t("title")}</h1>
          <p className="mt-2 text-body text-fg-muted">{t("text")}</p>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Button asChild size="lg" iconRight="arrow-right">
              <Link href={ROUTES.home}>{t("home")}</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href={GUEST_ROUTES.test}>{t("test")}</Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
