import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ROUTES } from "@/config/routes";
import { Wordmark } from "@/features/student/shell-v2/HeaderV2";

/** Login / Register / Parolni tiklash qobig'i (Qism 7.5): sokin fon, yuqorida logo + "Asosiyga", markazda karta (AuthFrame). */
export default function AuthLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("auth");
  return (
    <div className="v2-root flex min-h-dvh flex-col bg-canvas font-v2 text-fg">
      <header className="mx-auto flex w-full max-w-[1040px] items-center justify-between px-4 py-4 sm:px-6">
        <Link href={ROUTES.home} aria-label={t("homeAria")} className="inline-flex min-h-11 items-center">
          <Wordmark />
        </Link>
        <Link href={ROUTES.home} className="inline-flex h-11 items-center rounded-full px-4 text-small font-semibold text-fg-muted hover:bg-surface-2 hover:text-fg">
          {t("toHome")}
        </Link>
      </header>
      <main id="main" className="flex flex-1 items-start justify-center px-4 pb-10 pt-2 sm:items-center sm:px-6">
        {children}
      </main>
    </div>
  );
}
