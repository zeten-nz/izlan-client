"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button, ProgressRing } from "@/components/ui-v2";
import type { TopupConfig, TopupView } from "@/features/billing/types";
import { apiGetJson, apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatUzs } from "@/lib/money";

/**
 * Balansni to'ldirish (P2P) — Izlan 2.0 ko'rinishi. Mantiq eski TopupPanel bilan bir xil (o'sha endpoint'lar:
 * POST /wallet/topups, GET /wallet/topups/:id har 5s, /cancel). Farqi: raqamli qadamlar, katta nusxalash tugmalari,
 * taymer halqasi, "Ota-onamga yuborish" (Telegram ulashish).
 */

const PRESETS = [10_000, 30_000, 50_000, 100_000] as const;
const WINDOW_MS = 20 * 60_000;

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

function CopyRow({ label, value, copy, big, sub }: { label: string; value: string; copy: string; big?: boolean; sub?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(copy)) {
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        }
      }}
      aria-label={`${label}: ${value} — nusxalash`}
      className={cn(
        "flex w-full items-center gap-3 rounded-card p-3 text-left ring-1 ring-inset transition-colors sm:p-4",
        done ? "bg-success/10 ring-success" : "bg-surface ring-line hover:ring-line-strong",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-caption font-semibold text-fg-muted">{label}</span>
        <span className={cn("block whitespace-nowrap font-semibold tabular-nums", big ? "text-h1" : "text-h3")}>{value}</span>
        {sub && <span className="block truncate text-caption text-fg-muted">{sub}</span>}
      </span>
      <span className={cn("inline-flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-btn text-small font-semibold sm:w-auto sm:px-3", done ? "bg-success text-white" : "bg-surface-2 text-fg")}>
        <Icon name={done ? "check" : "copy"} size={20} />
        <span className="hidden sm:inline">{done ? "Nusxalandi" : "Nusxalash"}</span>
      </span>
    </button>
  );
}

function Step({ n, title, children, done }: { n: number; title: string; children?: React.ReactNode; done?: boolean }) {
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0 before:absolute before:bottom-0 before:left-[15px] before:top-9 before:w-0.5 before:bg-line last:before:hidden">
      <span className={cn("relative z-10 grid size-8 shrink-0 place-items-center rounded-full text-small font-bold", done ? "bg-success text-white" : "bg-fg text-fg-inverse")}>
        {done ? <Icon name="check" size={16} /> : n}
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <p className="text-small font-semibold">{title}</p>
        {children && <div className="mt-2">{children}</div>}
      </div>
    </li>
  );
}

/** Taymer faqat brauzerda hisoblanadi (serverda vaqt boshqacha — hydration nomuvofiqligi bo'lmasin). */
function useCountdown(until: string | null) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!until) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [until]);
  if (!until || now === null) return null;
  const left = Math.max(0, new Date(until).getTime() - now);
  const m = Math.floor(left / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  return { left, text: `${m}:${String(s).padStart(2, "0")}` };
}

function Alert({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-3 flex items-start gap-2 rounded-chip bg-danger/10 px-3 py-2.5 text-small text-danger-700">
      <Icon name="info" size={18} className="mt-px shrink-0" />
      {children}
    </p>
  );
}

export function TopupV2({
  config,
  initialPending,
  suggestAmount,
  onPaid,
}: {
  config: TopupConfig;
  initialPending: TopupView | null;
  suggestAmount?: number;
  onPaid: () => void;
}) {
  const [req, setReq] = useState<TopupView | null>(initialPending);
  const [amount, setAmount] = useState<number>(suggestAmount ?? 50_000);
  const [custom, setCustom] = useState(suggestAmount && !PRESETS.includes(suggestAmount as (typeof PRESETS)[number]) ? String(suggestAmount) : "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const timer = useCountdown(req?.status === "PENDING" ? req.expiresAt : null);

  const [seenSuggest, setSeenSuggest] = useState(suggestAmount);
  if (suggestAmount !== seenSuggest) {
    setSeenSuggest(suggestAmount);
    if (suggestAmount) {
      setAmount(suggestAmount);
      setCustom(PRESETS.includes(suggestAmount as (typeof PRESETS)[number]) ? "" : String(suggestAmount));
    }
  }

  const poll = useCallback(async () => {
    if (!req) return;
    const r = await apiGetJson<TopupView & { balanceUzs: number }>(`/wallet/topups/${req.id}`);
    if (!r.ok) return;
    setReq(r.data);
    if (r.data.status === "PAID") onPaid();
  }, [req, onPaid]);

  useEffect(() => {
    if (req?.status !== "PENDING") return;
    const id = setInterval(poll, 5000);
    const onFocus = () => void poll();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [req?.status, poll]);

  const status = req?.status === "PENDING" && timer?.left === 0 ? "EXPIRED" : req?.status;

  async function start() {
    setErr("");
    if (!Number.isInteger(amount) || amount < config.min || amount > config.max || amount % config.step !== 0) {
      setErr(`Summa ${formatUzs(config.min)} – ${formatUzs(config.max)} so‘m oralig‘ida va ${formatUzs(config.step)} ga karrali bo‘lsin.`);
      return;
    }
    setBusy(true);
    const r = await apiPost<TopupView>("/wallet/topups", { amount });
    setBusy(false);
    if (!r.ok) {
      setErr(r.code === "TOPUP_DISABLED" ? "To‘ldirish vaqtincha ishlamayapti. Birozdan so‘ng urinib ko‘ring." : r.message);
      return;
    }
    setReq(r.data);
  }

  async function cancel() {
    if (!req) return;
    setBusy(true);
    await apiPost(`/wallet/topups/${req.id}/cancel`, {});
    setBusy(false);
    setReq(null);
  }

  if (!config.enabled) {
    return (
      <div data-testid="topup-v2">
        <h2 className="text-h2">Balansni to‘ldirish</h2>
        <Alert>To‘ldirish vaqtincha ishlamayapti. Birozdan so‘ng qayta urinib ko‘ring.</Alert>
      </div>
    );
  }

  /* ── 1. Summa ── */
  if (!req || status === "CANCELLED") {
    return (
      <div data-testid="topup-v2">
        <h2 className="text-h2">Balansni to‘ldirish</h2>
        <p className="mt-1 text-small text-fg-muted">Summani tanlang — keyin karta va aniq summa beriladi. Istalgan bank ilovasidan o‘tkazasiz.</p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Summa">
          {PRESETS.map((p) => {
            const on = amount === p && !custom;
            return (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setAmount(p);
                  setCustom("");
                  setErr("");
                }}
                className={cn(
                  "h-14 rounded-card text-body font-semibold tabular-nums ring-inset transition-colors",
                  on ? "bg-brand-50 ring-2 ring-brand-500" : "bg-surface ring-1 ring-line hover:ring-line-strong",
                )}
              >
                {formatUzs(p)}
              </button>
            );
          })}
        </div>
        <label className="mt-2 flex h-14 items-center rounded-card bg-surface ring-1 ring-inset ring-line focus-within:ring-2 focus-within:ring-accent">
          <span className="sr-only">Boshqa summa</span>
          <input
            inputMode="numeric"
            placeholder="Boshqa summa"
            value={custom ? formatUzs(Number(custom)) : ""}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 7);
              setCustom(digits);
              setAmount(digits ? Number(digits) : 0);
              setErr("");
            }}
            className="min-w-0 flex-1 bg-transparent px-4 text-body font-semibold tabular-nums outline-none placeholder:font-normal placeholder:text-fg-subtle"
          />
          <span className="px-4 text-small text-fg-muted">so‘m</span>
        </label>
        <Alert>{err}</Alert>
        <Button size="lg" block className="mt-4" onClick={start} loading={busy} disabled={!amount} iconRight="arrow-right">
          {amount ? `${formatUzs(amount)} so‘m — davom etish` : "Summani kiriting"}
        </Button>
      </div>
    );
  }

  /* ── 2. To'lov ── */
  if (status === "PENDING") {
    const left = timer?.left ?? WINDOW_MS;
    const urgent = left < 3 * 60_000;
    const share = req.card
      ? `Izlan balansini to'ldirish: ${formatUzs(req.amount)} so'm (aynan shu summa) → karta ${req.card.number}${req.card.holder ? ` (${req.card.holder})` : ""}. ${timer?.text ?? ""} ichida.`
      : "";
    return (
      <div data-testid="topup-v2">
        <div className="flex items-center gap-3">
          <ProgressRing value={(left / WINDOW_MS) * 100} label={`Qolgan vaqt ${timer?.text ?? ""}`} size={56} stroke={6} className={urgent ? "text-danger" : undefined}>
            <span className={cn("text-caption font-semibold tabular-nums", urgent && "text-danger-700")}>{timer?.text}</span>
          </ProgressRing>
          <div className="min-w-0">
            <h2 className="text-h2">Kartaga o‘tkazing</h2>
            <p className="text-small text-fg-muted">Pul tushishi bilan balans o‘zi yangilanadi.</p>
          </div>
        </div>

        <ol className="mt-5">
          <Step n={1} title="Aynan shu summani nusxalang">
            <CopyRow label="Summa" value={`${formatUzs(req.amount)} so‘m`} copy={String(req.amount)} big />
            <p className="mt-2 text-caption text-fg-muted">
              Oxirgi {String(req.amount - req.baseAmount).padStart(2, "0")} so‘m — to‘lovingizni tanish uchun. Balansga {formatUzs(req.baseAmount)} so‘m tushadi.
            </p>
          </Step>
          {req.card && (
            <Step n={2} title="Karta raqamini nusxalang">
              <CopyRow label="Karta" value={req.card.number} copy={req.card.number.replace(/\s/g, "")} sub={req.card.holder || undefined} />
            </Step>
          )}
          <Step n={req.card ? 3 : 2} title="Bank ilovangizda o‘tkazing">
            <p className="text-caption text-fg-muted">Click, Payme, Uzum yoki istalgan bank ilovasi — «Kartaga o‘tkazma».</p>
          </Step>
          <Step n={req.card ? 4 : 3} title="Shu sahifaga qayting — tekshiramiz">
            <p className="flex items-center gap-2 text-caption text-fg-muted">
              <span className="inline-block size-2 animate-pulse rounded-full bg-success" aria-hidden />
              To‘lov kutilmoqda…
            </p>
          </Step>
        </ol>

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <Button variant="secondary" onClick={() => void poll()} iconLeft="check">
            Tekshirish
          </Button>
          {share && (
            <Button asChild variant="secondary">
              <a href={`https://t.me/share/url?url=${encodeURIComponent("https://izlan.uz")}&text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer">
                <Icon name="send" size={18} />
                Ota-onamga yuborish
              </a>
            </Button>
          )}
        </div>
        <Button variant="ghost" block className="mt-1" onClick={cancel} disabled={busy}>
          Boshqa summa tanlash
        </Button>
      </div>
    );
  }

  /* ── 3. Tushdi ── */
  if (status === "PAID") {
    return (
      <div className="text-center" data-testid="topup-v2">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-success text-white">
          <Icon name="check" size={32} />
        </span>
        <h2 className="mt-3 text-h1">+{formatUzs(req.baseAmount)} so‘m</h2>
        <p className="mt-1 text-body text-fg-muted">Balansingizga tushdi. Endi kursni ochishingiz mumkin.</p>
        <Button variant="secondary" className="mt-5" onClick={() => setReq(null)}>
          Yana to‘ldirish
        </Button>
      </div>
    );
  }

  /* ── Muddat o'tdi ── */
  return (
    <div data-testid="topup-v2">
      <h2 className="text-h2">Vaqt tugadi</h2>
      <p className="mt-2 text-body">{formatUzs(req.amount)} so‘m uchun 20 daqiqa o‘tdi.</p>
      <p className="mt-1 text-small text-fg-muted">
        Pulni allaqachon o‘tkazgan bo‘lsangiz — xavotir olmang, 24 soat ichida balansingizga yoziladi. Aks holda yangi summa oling.
      </p>
      <Button size="lg" block className="mt-5" onClick={() => setReq(null)}>
        Yangi summa olish
      </Button>
    </div>
  );
}
