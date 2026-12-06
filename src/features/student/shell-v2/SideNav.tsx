"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons/Icon";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/cn";
import { Wordmark } from "./HeaderV2";
import { LogoutItem } from "./MoreMenu";
import { LocaleSwitcher } from "@/i18n/LocaleSwitcher";
import { useGuest } from "./guest";
import { GUEST_ROUTES, navSet, type NavItemV2 } from "./nav";
import { ThemeSwitch } from "@/features/theme/ThemeSwitch";

function Item({ item, pathname }: { item: NavItemV2; pathname: string }) {
  const active = item.match(pathname);
  const { askSignup } = useGuest();
  const t = useTranslations("nav");
  const label = t(item.id);
  if (item.gate) {
    return (
      <li>
        <button
          type="button"
          onClick={() => askSignup(t(`gate.${item.id}`), item.id)}
          className="flex h-11 w-full items-center gap-3 rounded-[12px] px-3 text-left text-body font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <Icon name={item.icon} size={22} />
          {label}
          <Icon name="lock" size={16} className="ml-auto text-fg-subtle" />
        </button>
      </li>
    );
  }
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-11 items-center gap-3 rounded-[12px] px-3 text-body font-medium transition-colors",
          active
            ? "bg-brand-50 font-semibold text-brand-800 ring-1 ring-inset ring-brand-200 max:bg-brand-300 max:font-bold max:text-fg max:shadow-[inset_6px_0_0_var(--color-fg)] max:ring-0"
            : "text-fg-muted hover:bg-surface-2 hover:text-fg max:text-fg max:hover:bg-brand-100",
        )}
      >
        <Icon name={item.icon} size={22} filled={active} className={active ? "text-brand-700 max:text-fg" : undefined} />
        {label}
      </Link>
    </li>
  );
}

/** Desktop (lg+) chap yon menyu: logo, asosiy bo'limlar, vositalar, hisob. Ziyoly desktop tuzilmasi kabi. */
export function SideNav({ guest = false }: { guest?: boolean }) {
  const pathname = usePathname();
  const nav = navSet(guest);
  const t = useTranslations("nav");
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-line bg-surface lg:flex max:w-[260px] max:border-r-[3px] max:border-fg">
      <Link href={guest ? GUEST_ROUTES.home : ROUTES.student} aria-label={t("homeAria")} className="px-6 pb-4 pt-6">
        <Wordmark />
      </Link>
      <nav aria-label={t("aria")} className="no-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        <ul className="space-y-0.5">
          {nav.bottom.map((it) => (
            <Item key={it.id} item={it} pathname={pathname} />
          ))}
        </ul>
        <hr className="mx-3 my-3 border-line max:mx-0 max:border-t-2 max:border-fg" />
        <ul className="space-y-0.5">
          {nav.main.map((it) => (
            <Item key={it.id} item={it} pathname={pathname} />
          ))}
        </ul>
        <hr className="mx-3 my-3 border-line max:mx-0 max:border-t-2 max:border-fg" />
        <ul className="space-y-0.5">
          {nav.account.map((it) => (
            <Item key={it.id} item={it} pathname={pathname} />
          ))}
        </ul>
        {!guest && (
          <div className="mt-0.5">
            <LogoutItem compact />
          </div>
        )}
        <hr className="mx-3 my-3 border-line max:mx-0 max:border-t-2 max:border-fg" />
        <LocaleSwitcher compact className="px-2" />
        <ThemeSwitch variant="compact" className="mt-3 px-2" />
      </nav>
    </aside>
  );
}
