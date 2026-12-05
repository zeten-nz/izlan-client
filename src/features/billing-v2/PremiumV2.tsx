"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Badge, Button, Card, Dialog } from "@/components/ui-v2";
import type { CourseView, CoursesView, WalletView } from "@/features/billing/types";
import { apiGetJson, apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatUzs } from "@/lib/money";
import { TopupV2 } from "./TopupV2";

/**
 * "Premium va balans" — Izlan 2.0 (UI_V2). Mantiq eski BalanceView bilan bir xil: kurs xaridi
 * (POST /courses/:id/buy, idempotencyKey, PRICE_CHANGED / INSUFFICIENT_FUNDS), to'ldirish — TopupV2.
 * Tarif (1/3/12 oy) va "7 kun bepul" — narx qarori va server dizayni kutilmoqda (docs/izlan-2.0/07-QISM-6).
 */

const newKey = () => `c-${crypto.randomUUID()}`;
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("uz-UZ", { day: "numeric", month: "long", year: "numeric" });
const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("uz-UZ", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const BENEFITS = [
  "Kursning barcha darajalari va mavzulari",
  "Har mavzu oxirida test va natija tahlili",
  "Xatolar ustida ishlash va lug‘at takrorlash",
  "Har darajaning 1-mavzusi har doim bepul — avval sinab ko‘ring",
];

type Confirm = { course: CourseView; key: string; note?: string };

export function PremiumV2({ wallet: initialWallet, courses: initialCourses, buyId }: { wallet: WalletView; courses: CoursesView; buyId?: string }) {
  const [wallet, setWallet] = useState(initialWallet);
  const [courses, setCourses] = useState(initialCourses.courses);
  const [suggest, setSuggest] = useState<number | undefined>(undefined);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [notice, setNotice] = useState("");
  const topupRef = useRef<HTMLDivElement | null>(null);
  const highlightRef = useRef<HTMLLIElement | null>(null);
  const balance = wallet.balanceUzs;

  async function refresh() {
    const [w, c] = await Promise.all([apiGetJson<WalletView>("/wallet"), apiGetJson<CoursesView>("/courses")]);
    if (w.ok) setWallet(w.data);
    if (c.ok) setCourses(c.data.courses);
  }

  useEffect(() => {
    if (buyId && highlightRef.current) highlightRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [buyId]);

  async function doBuy() {
    if (!confirm) return;
    const { course, key } = confirm;
    setBusy(true);
    setErr("");
    const r = await apiPost<{ replay: boolean; balanceUzs: number; endsAt: string }>(`/courses/${course.id}/buy`, {
      idempotencyKey: key,
      expectedPrice: course.monthlyPriceUzs ?? undefined,
    });
    setBusy(false);
    if (r.ok) {
      setConfirm(null);
      setNotice(`«${course.title}» ${fmtDate(r.data.endsAt)} gacha ochildi.`);
      await refresh();
      return;
    }
    if (r.code === "PRICE_CHANGED") {
      const c = await apiGetJson<CoursesView>("/courses");
      const upd = c.ok ? c.data.courses.find((x) => x.id === course.id) : undefined;
      if (c.ok) setCourses(c.data.courses);
      if (upd) {
        setConfirm({ course: upd, key: newKey(), note: `Narx o‘zgargan: endi ${formatUzs(upd.monthlyPriceUzs ?? 0)} so‘m. Qayta tasdiqlang.` });
        return;
      }
    }
    setErr(r.code === "INSUFFICIENT_FUNDS" ? "Balansda mablag‘ yetarli emas — avval balansni to‘ldiring." : r.message);
  }

  const goTopup = (amount?: number) => {
    if (amount) setSuggest(amount);
    setTimeout(() => topupRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const shortBy = confirm ? Math.max(0, (confirm.course.monthlyPriceUzs ?? 0) - balance) : 0;
  const paid = courses.filter((c) => c.monthlyPriceUzs !== null);
  const free = courses.filter((c) => c.monthlyPriceUzs === null);
  const active = wallet.access.filter((a) => a.active);
  const pendingFirst = !!initialWallet.topup.pending;
  const topup = (
    <div ref={topupRef} className="scroll-mt-24">
      <Card className="p-5 sm:p-6">
        <TopupV2 config={wallet.topup} initialPending={wallet.topup.pending} suggestAmount={suggest} onPaid={() => void refresh()} />
      </Card>
    </div>
  );

  return (
    <div className="mx-auto max-w-[720px] space-y-6 px-4 py-5 sm:px-6 lg:py-8" data-testid="premium-v2">
      <header>
        <h1 className="text-display">Premium</h1>
        <p className="mt-1 text-body text-fg-muted">Balansni to‘ldiring va kursni bir bosishda oching. Har xarid — 30 kun.</p>
      </header>

      {/* Balans */}
      <section className="rounded-card bg-fg p-5 text-fg-inverse sm:p-6" aria-labelledby="balans-h">
        <p id="balans-h" className="text-small font-semibold opacity-75">
          Balans
        </p>
        <p className="mt-1 text-display tabular-nums">
          {formatUzs(balance)} <span className="text-h3 opacity-75">so‘m</span>
        </p>
        {active.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {active.map((a) => (
              <li key={a.directionId} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-caption font-semibold">
                <Icon name="premium" size={14} className="text-brand-300" />
                {a.directionTitle} · {fmtDate(a.endsAt)} gacha
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={() => goTopup()}
          className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-btn bg-brand-300 text-body font-semibold text-fg transition-transform active:scale-[0.98] sm:w-auto sm:px-6"
        >
          <Icon name="plus" size={20} />
          Balansni to‘ldirish
        </button>
      </section>

      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-card bg-success/10 px-4 py-3 text-small font-semibold text-success-700">
          <Icon name="check" size={18} />
          {notice}
        </p>
      )}

      {/* To'lov kutilayotgan bo'lsa — to'ldirish kartasi tepada (qaytib kelganda darhol ko'rinsin) */}
      {pendingFirst && topup}

      {/* Nimalar ochiladi */}
      <section className="rounded-card bg-tint-lilac p-5 sm:p-6" aria-labelledby="nima-h">
        <h2 id="nima-h" className="flex items-center gap-2 text-h2 text-ink-lilac">
          <Icon name="premium" size={24} />
          Premium nimalarni ochadi
        </h2>
        <ul className="mt-3 space-y-2">
          {BENEFITS.map((b) => (
            <li key={b} className="flex items-start gap-2 text-body">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ink-lilac text-white">
                <Icon name="check" size={13} />
              </span>
              {b}
            </li>
          ))}
        </ul>
      </section>

      {/* Kurslar */}
      <section aria-labelledby="kurslar-h">
        <h2 id="kurslar-h" className="text-h2">
          Kurslar
        </h2>
        {paid.length + free.length === 0 && <p className="mt-2 text-small text-fg-muted">Hozircha kurslar yo‘q.</p>}
        <ul className="mt-3 space-y-3">
          {[...paid, ...free].map((c) => {
            const isFree = c.monthlyPriceUzs === null;
            const highlight = buyId === c.id;
            const enough = !isFree && balance >= (c.monthlyPriceUzs ?? 0);
            return (
              <li
                key={c.id}
                ref={highlight ? highlightRef : undefined}
                className={cn("rounded-card bg-surface p-5 shadow-card ring-inset", highlight ? "ring-2 ring-accent" : "ring-1 ring-line/70")}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-caption font-semibold text-fg-muted">
                      {c.levels.length ? `${c.levels[0]}–${c.levels[c.levels.length - 1]}` : c.kind === "LANGUAGE" ? "Til" : "Fan"}
                    </p>
                    <h3 className="text-h2">{c.title}</h3>
                  </div>
                  {c.active ? <Badge tone="success" icon="check">Faol</Badge> : highlight ? <Badge tone="accent">Tanlangan</Badge> : null}
                </div>
                <p className="mt-1 text-small text-fg-muted">{c.description}</p>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                  <p className="flex items-baseline gap-1.5">
                    <span className="text-h1 tabular-nums">{isFree ? "Bepul" : formatUzs(c.monthlyPriceUzs!)}</span>
                    {!isFree && <span className="text-small text-fg-muted">so‘m / {c.accessDays} kun</span>}
                  </p>
                  {!isFree && (
                    <Button
                      variant={enough ? "primary" : "secondary"}
                      onClick={() => {
                        setErr("");
                        setNotice("");
                        setConfirm({ course: c, key: newKey() });
                      }}
                    >
                      {c.active ? "Uzaytirish" : "Ochish"}
                    </Button>
                  )}
                </div>
                {c.endsAt && (
                  <p className={cn("mt-2 text-caption", c.active ? "text-fg-muted" : "text-danger-700")}>
                    {c.active ? `${fmtDate(c.endsAt)} gacha ochiq` : `Muddat tugagan: ${fmtDate(c.endsAt)}`}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {!pendingFirst && topup}

      {/* Tarix */}
      <details className="group rounded-card bg-surface shadow-card ring-1 ring-inset ring-line/70">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-body font-semibold [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <Icon name="orders" size={20} className="text-fg-muted" />
            Amallar tarixi
            <span className="text-small font-normal text-fg-muted">({wallet.history.length})</span>
          </span>
          <Icon name="chevron-down" size={20} className="text-fg-subtle transition-transform group-open:rotate-180" />
        </summary>
        {wallet.history.length === 0 ? (
          <p className="px-4 pb-4 text-small text-fg-muted">Hali amallar yo‘q.</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {wallet.history.map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-4 py-3">
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", h.amount > 0 ? "bg-success/10 text-success-700" : "bg-surface-2 text-fg-muted")} aria-hidden>
                  <Icon name={h.amount > 0 ? "plus" : "lesson"} size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-small font-semibold">
                    {h.kind === "TOPUP" ? "To‘ldirish" : h.kind === "PURCHASE" ? `Kurs: ${h.directionTitle ?? ""}` : "Tuzatish"}
                  </p>
                  <p className="text-caption text-fg-muted">{fmtDateTime(h.createdAt)}</p>
                </div>
                <p className={cn("text-small font-semibold tabular-nums", h.amount > 0 ? "text-success-700" : "text-fg")}>
                  {h.amount > 0 ? "+" : "−"}
                  {formatUzs(Math.abs(h.amount))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </details>

      <Dialog
        open={!!confirm}
        onOpenChange={(o) => !o && !busy && setConfirm(null)}
        title={confirm?.course.title ?? ""}
        description={
          confirm ? `${formatUzs(confirm.course.monthlyPriceUzs ?? 0)} so‘m balansdan yechiladi, kurs ${confirm.course.accessDays} kunga ${confirm.course.active ? "uzaytiriladi" : "ochiladi"}.` : undefined
        }
        footer={
          confirm && (
            <>
              <Button variant="ghost" onClick={() => setConfirm(null)} disabled={busy}>
                Bekor qilish
              </Button>
              {shortBy > 0 ? (
                <Button
                  onClick={() => {
                    const amt = Math.max(wallet.topup.min, Math.ceil(shortBy / wallet.topup.step) * wallet.topup.step);
                    setConfirm(null);
                    goTopup(amt);
                  }}
                  iconRight="arrow-right"
                >
                  Balansni to‘ldirish
                </Button>
              ) : (
                <Button onClick={doBuy} loading={busy}>
                  Tasdiqlash
                </Button>
              )}
            </>
          )
        }
      >
        {confirm && (
          <div className="space-y-2 text-small">
            {shortBy > 0 ? (
              <p className="rounded-chip bg-warning/10 px-3 py-2.5 text-warning-700">
                Balansda {formatUzs(balance)} so‘m bor — yana <b>{formatUzs(shortBy)} so‘m</b> kerak.
              </p>
            ) : (
              <p className="text-fg-muted">Xariddan keyin balans: {formatUzs(balance - (confirm.course.monthlyPriceUzs ?? 0))} so‘m</p>
            )}
            {confirm.note && <p className="rounded-chip bg-warning/10 px-3 py-2.5 text-warning-700">{confirm.note}</p>}
            {err && <p className="rounded-chip bg-danger/10 px-3 py-2.5 text-danger-700">{err}</p>}
          </div>
        )}
      </Dialog>
    </div>
  );
}
