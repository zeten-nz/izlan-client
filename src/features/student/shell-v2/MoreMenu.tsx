"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button, Dialog, ListGroup, ListItem, Sheet } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { LocaleSwitcher } from "@/i18n/LocaleSwitcher";
import { useGuest } from "./guest";
import { navSet, type NavItemV2 } from "./nav";
import { ThemeSwitch } from "@/features/theme/ThemeSwitch";

/** Hisobdan chiqish: tasdiqlash oynasi bilan (tasodifiy bosishdan himoya). Server xato bersa — aytiladi (SEC-13). */
export function LogoutItem({ compact }: { compact?: boolean }) {
  const t = useTranslations("shell.logout");
  const tc = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logout() {
    setPending(true);
    setError(null);
    const res = await apiPost("/auth/logout", {});
    if (!res.ok) {
      setPending(false);
      setError(res.message);
      return;
    }
    window.location.assign(ROUTES.login);
  }

  return (
    <>
      <ListItem icon="logout" label={t("item")} tone="danger" onClick={() => setOpen(true)} className={cn(compact && "min-h-11 py-1.5")} />
      <Dialog
        open={open}
        onOpenChange={(v) => !pending && setOpen(v)}
        title={t("title")}
        description={t("text")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              {tc("cancel")}
            </Button>
            <Button variant="danger" onClick={logout} loading={pending}>
              {t("confirm")}
            </Button>
          </>
        }
      >
        {error && (
          <p role="alert" className="rounded-[12px] bg-tint-rose px-3 py-2 text-small text-ink-rose">
            {error}
          </p>
        )}
      </Dialog>
    </>
  );
}

function Items({ items, pathname }: { items: NavItemV2[]; pathname: string }) {
  const { askSignup } = useGuest();
  const t = useTranslations("nav");
  return (
    <ListGroup>
      {items.map((it) => {
        const active = it.match(pathname);
        if (it.gate) return <ListItem key={it.id} icon={it.icon} label={t(it.id)} onClick={() => askSignup(t(`gate.${it.id}`), it.id)} trailing={<Icon name="lock" size={16} className="text-fg-subtle" />} />;
        return (
          <ListItem key={it.id} href={it.href} icon={it.icon} label={t(it.id)} current={active} />
        );
      })}
    </ListGroup>
  );
}

/** Mobil "Yana" varag'i: pastki menyudagi 5-tugma ochadi. Yopilishi (sahifa almashganda ham) — ota komponentda. */
export function MoreSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const pathname = usePathname();
  const { guest } = useGuest();
  const nav = navSet(guest);
  const t = useTranslations("nav");
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t("more")}>
      <Items items={nav.main} pathname={pathname} />
      <hr className="mx-3 my-2 border-line max:mx-0 max:border-t-2 max:border-fg" />
      <Items items={nav.account} pathname={pathname} />
      {!guest && <LogoutItem />}
      <hr className="mx-3 my-3 border-line max:mx-0 max:border-t-2 max:border-fg" />
      <LocaleSwitcher className="px-1" />
      <ThemeSwitch className="mt-4 px-1" />
    </Sheet>
  );
}
