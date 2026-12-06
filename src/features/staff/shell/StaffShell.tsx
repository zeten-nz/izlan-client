"use client";

import { MotionConfig } from "motion/react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icon";
import { Badge, ListGroup, ListItem, Sheet, Toaster } from "@/components/ui-v2";
import { LocaleSwitcher } from "@/i18n/LocaleSwitcher";
import { apiGetJson } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Wordmark } from "@/features/student/shell-v2/HeaderV2";
import { LogoutItem } from "@/features/student/shell-v2/MoreMenu";
import { ThemeSwitch } from "@/features/theme/ThemeSwitch";
import { isStaffFocus, staffNav, type StaffNavItem, type StaffRole } from "./nav";

export type StaffUser = { role: StaffRole; username: string; firstName: string };

/** Javobsiz savollar soni (faqat ustoz): sahifa almashganda yangilanadi. */
function useCounts(role: StaffRole, pathname: string) {
  const [questions, setQuestions] = useState<number | null>(null);
  useEffect(() => {
    if (role !== "TEACHER") return;
    let alive = true;
    apiGetJson<{ open: number }>("/staff/questions/count").then((r) => {
      if (alive && r.ok) setQuestions(r.data.open);
    });
    return () => {
      alive = false;
    };
  }, [role, pathname]);
  return { questions };
}

function Count({ n, className }: { n: number | null | undefined; className?: string }) {
  if (!n) return null;
  return (
    <span className={cn("ml-auto inline-grid h-6 min-w-6 place-items-center rounded-full bg-danger px-1.5 text-caption font-bold text-white max:rounded-none max:border-2 max:border-fg", className)}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

function RoleBadge({ role }: { role: StaffRole }) {
  const t = useTranslations("staff.role");
  return <Badge tone={role === "ADMIN" ? "premium" : "brand"}>{t(role)}</Badge>;
}

function SideItem({ item, pathname, count }: { item: StaffNavItem; pathname: string; count?: number | null }) {
  const t = useTranslations("staff.nav");
  const active = item.match(pathname);
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-[12px] px-3 py-1.5 text-body font-medium leading-tight transition-colors",
          active
            ? "bg-brand-50 font-semibold text-brand-800 ring-1 ring-inset ring-brand-200 max:bg-brand-300 max:font-bold max:text-fg max:shadow-[inset_6px_0_0_var(--color-fg)] max:ring-0"
            : "text-fg-muted hover:bg-surface-2 hover:text-fg max:text-fg max:hover:bg-brand-100",
        )}
      >
        <Icon name={item.icon} size={22} filled={active} className={active ? "text-brand-700 max:text-fg" : undefined} />
        <span className="min-w-0 break-words">{t(item.id)}</span>
        <Count n={count} />
      </Link>
    </li>
  );
}

const hr = "mx-3 my-3 border-line max:mx-0 max:border-t-2 max:border-fg";

/** Desktop (lg+) yon menyu: logo + rol, bo'limlar, vositalar, foydalanuvchi, til, dizayn, chiqish. */
function StaffSideNav({ user, pathname, counts }: { user: StaffUser; pathname: string; counts: ReturnType<typeof useCounts> }) {
  const nav = staffNav(user.role);
  const t = useTranslations("staff");
  return (
    <aside className="sticky top-0 hidden h-dvh w-[256px] shrink-0 flex-col border-r border-line bg-surface lg:flex max:w-[264px] max:border-r-[3px] max:border-fg">
      <div className="flex items-center gap-2 px-6 pb-4 pt-6">
        <Link href={nav.home} aria-label={t("homeAria")} className="inline-flex min-h-11 items-center">
          <Wordmark />
        </Link>
        <RoleBadge role={user.role} />
      </div>
      <nav aria-label={t("aria")} className="no-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        <ul className="space-y-0.5">
          {nav.main.map((it) => (
            <SideItem key={it.id} item={it} pathname={pathname} count={it.badge ? counts[it.badge] : undefined} />
          ))}
        </ul>
        <hr className={hr} />
        <ul className="space-y-0.5">
          {nav.tools.map((it) => (
            <SideItem key={it.id} item={it} pathname={pathname} />
          ))}
        </ul>
        <hr className={hr} />
        <p className="truncate px-3 pb-1 text-small text-fg-muted">
          {user.firstName} · @{user.username}
        </p>
        <LogoutItem compact />
        <hr className={hr} />
        <LocaleSwitcher compact className="px-2" />
        <ThemeSwitch variant="compact" className="mt-3 px-2" />
      </nav>
    </aside>
  );
}

const tab = "flex h-full w-full flex-col items-center justify-center gap-1 rounded-[14px] text-[11px] font-semibold leading-none transition-colors max:font-bold";
const tabOn = "bg-brand-50 text-brand-700 max:bg-transparent max:text-fg-inverse";
const tabOff = "text-fg-muted active:bg-surface-2 max:text-fg-inverse/80 max:active:bg-fg-inverse/10";
const plate = (on: boolean) => cn("relative inline-grid place-items-center max:h-7 max:w-10", on && "max:border-2 max:border-fg-inverse max:bg-brand-300 max:text-fg");

/** Mobil pastki menyu (lg dan past): asosiy bo'limlar + "Yana" varag'i. */
function StaffBottomNav({ user, pathname, counts }: { user: StaffUser; pathname: string; counts: ReturnType<typeof useCounts> }) {
  const nav = staffNav(user.role);
  const t = useTranslations("staff");
  const tn = useTranslations("staff.nav");
  const [more, setMore] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    if (more) setMore(false);
  }
  const moreActive = more || nav.more.some((i) => i.match(pathname));
  const cols = nav.bottom.length + 1;
  return (
    <>
      <nav aria-label={t("ariaMain")} className="fixed inset-x-0 bottom-0 z-40 bg-surface pb-[env(safe-area-inset-bottom)] shadow-nav lg:hidden max:bg-fg max:shadow-none">
        <ul className="mx-auto grid h-[68px] max-w-[560px] gap-1 px-2 py-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {nav.bottom.map((it) => {
            const on = it.match(pathname);
            const n = it.badge ? counts[it.badge] : null;
            return (
              <li key={it.id}>
                <Link href={it.href} aria-current={on ? "page" : undefined} className={cn(tab, on ? tabOn : tabOff)}>
                  <span className={plate(on)}>
                    <Icon name={it.icon} size={24} filled={on} />
                    {n ? (
                      <span className="absolute -right-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white max:rounded-none" aria-label={t("unread", { n })}>
                        {n > 9 ? "9+" : n}
                      </span>
                    ) : null}
                  </span>
                  <span className="max-w-full truncate px-0.5">{tn(it.id)}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" aria-expanded={more} className={cn(tab, moreActive ? tabOn : tabOff)}>
              <span className={plate(moreActive)}>
                <Icon name="more" size={24} />
              </span>
              <span>{t("more")}</span>
            </button>
          </li>
        </ul>
      </nav>
      <Sheet open={more} onOpenChange={setMore} title={t("more")}>
        <ListGroup>
          {nav.more.map((it) => (
            <ListItem key={it.id} href={it.href} icon={it.icon} label={tn(it.id)} current={it.match(pathname)} />
          ))}
        </ListGroup>
        <hr className={hr} />
        <p className="truncate px-3 pb-1 text-small text-fg-muted">
          {user.firstName} · @{user.username}
        </p>
        <LogoutItem />
        <hr className={hr} />
        <LocaleSwitcher className="px-1" />
        <ThemeSwitch className="mt-4 px-1" />
      </Sheet>
    </>
  );
}

/**
 * Ustoz va admin qobig'i (docs/ustoz-admin/02-U1-QOBIQ.md): o'quvchi qobig'i (shell-v2) tuzilmasida.
 *  - desktop (lg+): chap yon menyu + kontent;
 *  - mobil: ixcham sarlavha + pastki menyu + "Yana" varag'i.
 * Dars muharriri va "Sinfda ko'rsatish" — qobiqsiz (to'liq ekran).
 */
export function StaffShell({ user, children }: { user: StaffUser; children: ReactNode }) {
  const pathname = usePathname();
  const counts = useCounts(user.role, pathname);
  const t = useTranslations("staff");
  const nav = staffNav(user.role);
  if (isStaffFocus(pathname)) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="v2-root min-h-dvh bg-canvas font-v2 text-fg">
          <main id="main">{children}</main>
          <Toaster />
        </div>
      </MotionConfig>
    );
  }
  return (
    <MotionConfig reducedMotion="user">
      <div className="v2-root min-h-dvh bg-canvas font-v2 text-fg lg:flex">
        <StaffSideNav user={user} pathname={pathname} counts={counts} />
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur lg:hidden max:border-b-[3px] max:border-fg max:bg-surface max:backdrop-blur-none">
            <div className="mx-auto flex h-14 max-w-[720px] items-center justify-between gap-3 px-4">
              <Link href={nav.home} aria-label={t("homeAria")} className="inline-flex min-h-11 items-center">
                <Wordmark />
              </Link>
              <RoleBadge role={user.role} />
            </div>
          </header>
          <main id="main" className="pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-10">
            {children}
          </main>
        </div>
        <StaffBottomNav user={user} pathname={pathname} counts={counts} />
        <Toaster />
      </div>
    </MotionConfig>
  );
}
