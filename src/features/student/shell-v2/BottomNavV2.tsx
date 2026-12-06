"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { MoreSheet } from "./MoreMenu";
import { useGuest } from "./guest";
import { GUEST_MORE_MAIN, isFocusMode, isMoreActive, navSet, PRACTICE, type NavItemV2 } from "./nav";

/** Matn kiritish maydoni fokusda (klaviatura ochiq) — menyu yashirinadi, maydon ustiga chiqib qolmasin. */
function useTyping() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const isTextField = (t: EventTarget | null) =>
      t instanceof HTMLElement &&
      (t.tagName === "TEXTAREA" ||
        t.tagName === "SELECT" ||
        t.isContentEditable ||
        (t instanceof HTMLInputElement && !["radio", "checkbox", "button", "submit", "reset", "range", "file", "color"].includes(t.type)));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const on = (e: FocusEvent) => {
      if (!isTextField(e.target)) return;
      clearTimeout(timer);
      setTyping(true);
    };
    // Kechiktirib qaytariladi: maydondan tugmaga o'tishda (blur → click) menyu tugma ustiga chiqib qolmasin
    const off = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setTyping(false), 350);
    };
    document.addEventListener("focusin", on);
    document.addEventListener("focusout", off);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("focusin", on);
      document.removeEventListener("focusout", off);
    };
  }, []);
  return typing;
}

const tab =
  "flex h-full flex-col items-center justify-center gap-1 rounded-[14px] text-[11px] font-semibold leading-none transition-colors max:font-bold";
/** Maksimalizm: ink menyu, faol bo'lim ikonkasi acid kvadrat plitada (M3.2) */
const tabOn = "bg-brand-50 text-brand-700 max:bg-transparent max:text-fg-inverse";
const tabOff = "text-fg-muted active:bg-surface-2 max:text-fg-inverse/80 max:active:bg-fg-inverse/10";
const plate = (on: boolean) =>
  cn("inline-grid place-items-center max:h-7 max:w-10", on && "max:border-2 max:border-fg-inverse max:bg-brand-300 max:text-fg");

function Tab({ item, active }: { item: NavItemV2; active: boolean }) {
  const t = useTranslations("nav");
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(tab, active ? tabOn : tabOff)}
    >
      <span className={plate(active)}>
        <Icon name={item.icon} size={24} filled={active} />
      </span>
      <span className="max-w-full truncate px-0.5">{t(item.id)}</span>
    </Link>
  );
}

/**
 * Mobil pastki menyu (lg dan past): Asosiy · O'rganish · [Mashq] · Musobaqa · Yana.
 * Markaziy "Mashq" — rangli ko'tarilgan tugma (Ziyoly'dagi markaziy Chat kabi asosiy harakat).
 * Dars/test (fokus rejimi) va klaviatura ochiq paytda yashiriladi.
 */
export function BottomNavV2({ guest = false }: { guest?: boolean }) {
  const { askSignup } = useGuest();
  const t = useTranslations("nav");
  const pathname = usePathname();
  const typing = useTyping();
  const [more, setMore] = useState(false);
  // Sahifa almashsa (varaqdagi havola bosildi) — varaq yopiladi. Render paytida, effektsiz.
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    if (more) setMore(false);
  }

  if (isFocusMode(pathname) || typing) return <MoreSheet open={false} onOpenChange={setMore} />;

  const [home, learn, practice, compete] = navSet(guest).bottom;
  const practiceActive = !guest && PRACTICE.match(pathname);
  const moreActive = more || (guest ? GUEST_MORE_MAIN.some((i) => i.match(pathname)) : isMoreActive(pathname));
  const practiceInner = (
    <>
      <span
        className={cn(
          "-mt-1 grid size-12 place-items-center rounded-[16px] bg-brand-300 text-fg-on-brand shadow-[0_3px_0_var(--color-brand-500)] transition-transform group-active:translate-y-[2px] group-active:shadow-[0_1px_0_var(--color-brand-500)]",
          // Maksimalizm: ekrandagi yagona "baqiriq" — ko'tarilgan, qiyshiq acid kvadrat; bosilganda botadi
          "max:-mt-4 max:-rotate-3 max:border-[3px] max:border-fg max:shadow-[4px_4px_0_var(--color-fg-inverse)] max:group-active:translate-x-[4px] max:group-active:translate-y-[4px] max:group-active:shadow-none",
          practiceActive && "ring-2 ring-brand-600 ring-offset-2 ring-offset-surface max:ring-0",
        )}
      >
        <Icon name={practice.icon} size={24} filled={practiceActive} />
      </span>
      {t(practice.id)}
    </>
  );
  const practiceCls = "group flex flex-col items-center gap-1 text-[11px] font-semibold leading-none text-fg max:font-bold max:text-fg-inverse";

  return (
    <>
      <nav
        aria-label={t("ariaMain")}
        className="fixed inset-x-0 bottom-0 z-40 bg-surface shadow-nav pb-[env(safe-area-inset-bottom)] lg:hidden max:bg-fg max:shadow-none"
      >
        <ul className="mx-auto grid h-[68px] max-w-[560px] grid-cols-5 gap-1 px-2 py-1.5">
          <li>
            <Tab item={home} active={home.match(pathname)} />
          </li>
          <li>
            <Tab item={learn} active={learn.match(pathname)} />
          </li>
          <li className="flex items-center justify-center">
            {practice.gate ? (
              <button type="button" onClick={() => askSignup(t(`gate.${practice.id}`), practice.id)} className={practiceCls}>
                {practiceInner}
              </button>
            ) : (
              <Link href={practice.href} aria-current={practiceActive ? "page" : undefined} className={practiceCls}>
                {practiceInner}
              </Link>
            )}
          </li>
          <li>
            <Tab item={compete} active={compete.match(pathname)} />
          </li>
          <li>
            <button
              type="button"
              onClick={() => setMore(true)}
              aria-haspopup="dialog"
              aria-expanded={more}
              className={cn(tab, "w-full", moreActive ? tabOn : tabOff)}
            >
              <span className={plate(moreActive)}>
                <Icon name="more" size={24} />
              </span>
              <span>{t("more")}</span>
            </button>
          </li>
        </ul>
      </nav>
      <MoreSheet open={more} onOpenChange={setMore} />
    </>
  );
}
