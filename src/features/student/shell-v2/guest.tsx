"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icon";
import { toast } from "sonner";
import { Button, Sheet } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import { track } from "@/lib/analytics";
import { apiPost } from "@/lib/api";
import { clearGuestResult, readGuestResult } from "@/lib/guest-placement";

/**
 * Mehmon rejimi konteksti (Qism 7). `guest` — kirmagan foydalanuvchi; `askSignup(sabab)` — sahifadan chiqarmasdan
 * "Davom etish uchun kiring" varag'ini ochadi.
 */
type GuestCtx = { guest: boolean; askSignup: (reason: string, source?: string) => void };
const Ctx = createContext<GuestCtx>({ guest: false, askSignup: () => {} });
export const useGuest = () => useContext(Ctx);

export function GuestProvider({ guest, children }: { guest: boolean; children: ReactNode }) {
  const [reason, setReason] = useState<string | null>(null);
  const askSignup = useCallback((r: string, source = "unknown") => {
    setReason(r);
    track("signup_prompt_shown", { source });
  }, []);
  const value = useMemo(() => ({ guest, askSignup }), [guest, askSignup]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {guest && <SignupSheet reason={reason} onClose={() => setReason(null)} />}
    </Ctx.Provider>
  );
}

function SignupSheet({ reason, onClose }: { reason: string | null; onClose: () => void }) {
  return (
    <Sheet open={reason !== null} onOpenChange={(o) => !o && onClose()} title="Davom etish uchun kiring">
      <div className="flex items-start gap-3 rounded-card bg-brand-50 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-300 text-fg">
          <Icon name="lock" size={20} />
        </span>
        <p className="text-body">{reason}</p>
      </div>
      <ul className="mt-4 space-y-2 text-small text-fg-muted">
        {["Ro‘yxatdan o‘tish bepul — 1 daqiqa", "Daraja testi natijangiz saqlanadi", "Darslar, XP va reyting — bitta hisobda"].map((t) => (
          <li key={t} className="flex items-center gap-2">
            <Icon name="check" size={18} className="text-success-700" />
            {t}
          </li>
        ))}
      </ul>
      <div className="mt-5 grid gap-2">
        <Button asChild size="lg" block>
          <Link href={ROUTES.register}>Bepul ro‘yxatdan o‘tish</Link>
        </Button>
        <Button asChild variant="secondary" size="lg" block>
          <Link href={ROUTES.login}>Menda hisob bor — kirish</Link>
        </Button>
      </div>
    </Sheet>
  );
}

/**
 * Kirgan o'quvchi qobig'ida: brauzerda mehmon test natijasi bo'lsa — akkauntga biriktiradi (bir marta).
 * Muddati o'tgan/buzilgan token (400) yoki yo'nalishlar chegarasi (409) — natija o'chiriladi, sabab aytiladi.
 */
export function GuestResultClaim() {
  const router = useRouter();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const saved = readGuestResult();
    if (!saved) return;
    void apiPost<{ applied: boolean; duplicate: boolean }>("/learning/guest-placement/claim", { token: saved.token }).then((res) => {
      if (res.ok) {
        clearGuestResult();
        track("guest_claim", { applied: res.data.applied });
        if (!res.data.duplicate) {
          toast.success(
            res.data.applied
              ? `Daraja testi natijangiz saqlandi: ${saved.directionTitle}${saved.resultCode ? ` — ${saved.resultCode}` : ""}`
              : "Test natijasi tarixga yozildi. Joriy darajangiz o‘zgarmadi.",
          );
        }
        router.refresh();
        return;
      }
      if (res.status === 400 || res.status === 404 || res.status === 409) {
        clearGuestResult();
        if (res.status === 409) toast.error(res.message);
      }
      // 401/403 (o'quvchi emas) yoki tarmoq — keyingi safar qayta urinamiz
    });
  }, [router]);
  return null;
}

/** Sarlavhada (mehmon): "Kirish" + desktop'da "Bepul boshlash". Ziyoly kabi — o'ng yuqorida faqat kirish. */
export function GuestLoginButtons({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="secondary" size="sm">
        <Link href={ROUTES.login}>Kirish</Link>
      </Button>
      {!compact && (
        <Button asChild size="sm">
          <Link href={ROUTES.register}>Bepul boshlash</Link>
        </Button>
      )}
    </div>
  );
}
