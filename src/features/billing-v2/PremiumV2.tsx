"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Badge, Button, Card, Dialog } from "@/components/ui-v2";
import type { CourseView, CoursesView, WalletView } from "@/features/billing/types";
import { apiGetJson, apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatUzs } from "@/lib/money";
import { INTL_TAG, isLocale } from "@/i18n/config";
import { TopupV2 } from "./TopupV2";

/**
 * "Premium va balans" — Izlan 2.0 (UI_V2). Mantiq eski BalanceView bilan bir xil: kurs xaridi
 * (POST /courses/:id/buy, idempotencyKey, PRICE_CHANGED / INSUFFICIENT_FUNDS), to'ldirish — TopupV2.
 * Tarif (1/3/12 oy) va "7 kun bepul" — narx qarori va server dizayni kutilmoqda (docs/izlan-2.0/07-QISM-6).
 */

const newKey = () => `c-${crypto.randomUUID()}`;
const BENEFITS = ["b1", "b2", "b3", "b4"] as const;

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
  const t = useTranslations("premium");
  const tc = useTranslations("common");
  const locale = useLocale();
  const tag = INTL_TAG[isLocale(locale) ? locale : "uz"];
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(tag, { day: "numeric", month: "long", year: "numeric" });
  const fmtDateTime = (iso: string) => new Date(iso).toLocaleString(tag, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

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
      setNotice(t("opened", { title: course.title, date: fmtDate(r.data.endsAt) }));
      await refresh();
      return;
    }
    if (r.code === "PRICE_CHANGED") {
      const c = await apiGetJson<CoursesView>("/courses");
      const upd = c.ok ? c.data.courses.find((x) => x.id === course.id) : undefined;
      if (c.ok) setCourses(c.data.courses);
      if (upd) {
        setConfirm({ course: upd, key: newKey(), note: t("priceChanged", { price: formatUzs(upd.monthlyPriceUzs ?? 0) }) });
        return;
      }
    }
    setErr(r.code === "INSUFFICIENT_FUNDS" ? t("noFunds") : r.message);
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
        <p className="mt-1 text-body text-fg-muted">{t("lead")}</p>
      </header>

      {/* Balans */}
      <section className="rounded-card bg-fg p-5 text-fg-inverse sm:p-6" aria-labelledby="balans-h">
        <p id="balans-h" className="text-small font-semibold opacity-75">
          {t("balance")}
        </p>
        <p className="mt-1 text-display tabular-nums">
          {formatUzs(balance)} <span className="text-h3 opacity-75">{t("cur")}</span>
        </p>
        {active.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {active.map((a) => (
              <li key={a.directionId} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-caption font-semibold">
                <Icon name="premium" size={14} className="text-brand-300" />
                {t("until", { title: a.directionTitle, date: fmtDate(a.endsAt) })}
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
          {t("topup")}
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
          {t("whatTitle")}
        </h2>
        <ul className="mt-3 space-y-2">
          {BENEFITS.map((b) => (
            <li key={b} className="flex items-start gap-2 text-body">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ink-lilac text-white">
                <Icon name="check" size={13} />
              </span>
              {t(`benefits.${b}`)}
            </li>
          ))}
        </ul>
      </section>

      {/* Kurslar */}
      <section aria-labelledby="kurslar-h">
        <h2 id="kurslar-h" className="text-h2">
          {t("courses")}
        </h2>
        {paid.length + free.length === 0 && <p className="mt-2 text-small text-fg-muted">{t("noCourses")}</p>}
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
                      {c.levels.length ? `${c.levels[0]}–${c.levels[c.levels.length - 1]}` : c.kind === "LANGUAGE" ? t("language") : t("subject")}
                    </p>
                    <h3 className="text-h2">{c.title}</h3>
                  </div>
                  {c.active ? <Badge tone="success" icon="check">{t("active")}</Badge> : highlight ? <Badge tone="accent">{t("selected")}</Badge> : null}
                </div>
                <p className="mt-1 text-small text-fg-muted">{c.description}</p>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                  <p className="flex items-baseline gap-1.5">
                    <span className="text-h1 tabular-nums">{isFree ? t("free") : formatUzs(c.monthlyPriceUzs!)}</span>
                    {!isFree && <span className="text-small text-fg-muted">{t("perDays", { n: c.accessDays })}</span>}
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
                      {c.active ? t("extend") : t("open")}
                    </Button>
                  )}
                </div>
                {c.endsAt && (
                  <p className={cn("mt-2 text-caption", c.active ? "text-fg-muted" : "text-danger-700")}>
                    {c.active ? t("openUntil", { date: fmtDate(c.endsAt) }) : t("expired", { date: fmtDate(c.endsAt) })}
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
            {t("history")}
            <span className="text-small font-normal text-fg-muted">({wallet.history.length})</span>
          </span>
          <Icon name="chevron-down" size={20} className="text-fg-subtle transition-transform group-open:rotate-180" />
        </summary>
        {wallet.history.length === 0 ? (
          <p className="px-4 pb-4 text-small text-fg-muted">{t("noHistory")}</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {wallet.history.map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-4 py-3">
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", h.amount > 0 ? "bg-success/10 text-success-700" : "bg-surface-2 text-fg-muted")} aria-hidden>
                  <Icon name={h.amount > 0 ? "plus" : "lesson"} size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-small font-semibold">
                    {h.kind === "TOPUP" ? t("hTopup") : h.kind === "PURCHASE" ? t("hPurchase", { title: h.directionTitle ?? "" }) : t("hAdjust")}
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
          confirm ? t("confirmText", { price: formatUzs(confirm.course.monthlyPriceUzs ?? 0), days: confirm.course.accessDays, action: confirm.course.active ? t("actExtend") : t("actOpen") }) : undefined
        }
        footer={
          confirm && (
            <>
              <Button variant="ghost" onClick={() => setConfirm(null)} disabled={busy}>
                {tc("cancel")}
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
                  {t("topup")}
                </Button>
              ) : (
                <Button onClick={doBuy} loading={busy}>
                  {t("confirm")}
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
                {t.rich("shortBy", { balance: formatUzs(balance), need: formatUzs(shortBy), b: (ch) => <b>{ch}</b> })}
              </p>
            ) : (
              <p className="text-fg-muted">{t("after", { amount: formatUzs(balance - (confirm.course.monthlyPriceUzs ?? 0)) })}</p>
            )}
            {confirm.note && <p className="rounded-chip bg-warning/10 px-3 py-2.5 text-warning-700">{confirm.note}</p>}
            {err && <p className="rounded-chip bg-danger/10 px-3 py-2.5 text-danger-700">{err}</p>}
          </div>
        )}
      </Dialog>
    </div>
  );
}
