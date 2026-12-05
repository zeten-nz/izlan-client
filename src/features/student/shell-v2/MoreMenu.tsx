"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button, Dialog, ListGroup, ListItem, Sheet } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useGuest } from "./guest";
import { navSet, type NavItemV2 } from "./nav";

/** Hisobdan chiqish: tasdiqlash oynasi bilan (tasodifiy bosishdan himoya). Server xato bersa — aytiladi (SEC-13). */
export function LogoutItem({ compact }: { compact?: boolean }) {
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
      <ListItem icon="logout" label="Chiqish" tone="danger" onClick={() => setOpen(true)} className={cn(compact && "min-h-11 py-1.5")} />
      <Dialog
        open={open}
        onOpenChange={(v) => !pending && setOpen(v)}
        title="Hisobdan chiqasizmi?"
        description="Keyingi safar kirish uchun login va parol kerak bo'ladi."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              Bekor qilish
            </Button>
            <Button variant="danger" onClick={logout} loading={pending}>
              Ha, chiqish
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
  return (
    <ListGroup>
      {items.map((it) => {
        const active = it.match(pathname);
        if (it.gate) return <ListItem key={it.id} icon={it.icon} label={it.label} onClick={() => askSignup(it.gate!, it.id)} trailing={<Icon name="lock" size={16} className="text-fg-subtle" />} />;
        return (
          <ListItem key={it.id} href={it.href} icon={it.icon} label={it.label} current={active} />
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
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Yana">
      <Items items={nav.main} pathname={pathname} />
      <hr className="mx-3 my-2 border-line" />
      <Items items={nav.account} pathname={pathname} />
      {!guest && <LogoutItem />}
    </Sheet>
  );
}
