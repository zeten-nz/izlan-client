"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Badge, Tabs, type BadgeTone } from "@/components/ui-v2";
import { apiGetJson, apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatUzs } from "@/lib/money";
import { Field, LoadState, inputCls, primaryBtn, smallBtn } from "./kit";
import { Panel } from "./ui";

type IncomeStatus = "MATCHED" | "LATE_MATCHED" | "REVIEW" | "ASSIGNED" | "IGNORED";

type Overview = {
  pending: Array<{ id: string; username: string; amount: number; baseAmount: number; createdAt: string; expiresAt: string }>;
  recent: Array<{
    id: string;
    source: string;
    amount: number;
    receivedAt: string;
    status: IncomeStatus;
    reasonText: string | null;
    creditedAmount: number | null;
    username: string | null;
  }>;
};

type ReviewItem = {
  id: string;
  amount: number;
  receivedAt: string;
  reasonText: string | null;
  suggestedCredit: number;
  similar: Array<{ username: string; amount: number; status: string; createdAt: string }>;
};

type Report = {
  month: string;
  credited: { count: number; sum: number; creditedSum: number };
  review: { count: number; sum: number };
  ignored: { count: number; sum: number };
  days: Array<{ day: string; count: number; sum: number }>;
};

type RecordResult =
  | { result: "MATCH" | "LATE_MATCH"; incomeId: string; credited: number; username: string; balanceUzs: number }
  | { result: "REVIEW"; incomeId: string; reason: string; reasonText: string }
  | { result: "DUPLICATE"; incomeId: string };

type Tab = "pending" | "review" | "recent" | "report";
const TABS: Tab[] = ["pending", "review", "recent", "report"];

const STATUS_TONE: Record<IncomeStatus, BadgeTone> = {
  MATCHED: "success",
  LATE_MATCHED: "success",
  ASSIGNED: "success",
  REVIEW: "danger",
  IGNORED: "neutral",
};

/** 25.11 14:07 — mahalliy vaqtda, kun.oy (locale farqi bo'lmasin). */
const fmtTime = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** "50 037", "50.037,00 UZS", "50037" → 50037. Tiyin (",00") tashlanadi; boshqa kasr — null. */
export function parseSom(input: string): number | null {
  let s = input.trim().replace(/\s*(uzs|so['ʻ’`]?m|сум)\s*$/i, "");
  const frac = /[.,](\d{1,2})$/.exec(s);
  if (frac) {
    if (Number(frac[1]) !== 0) return null;
    s = s.slice(0, -frac[0].length);
  }
  const digits = s.replace(/[\s.,]/g, "");
  if (!/^\d{1,10}$/.test(digits)) return null;
  const n = Number(digits);
  return n > 0 ? n : null;
}

/** datetime-local qiymati uchun hozirgi mahalliy vaqt. */
function nowLocal() {
  const d = new Date();
  d.setSeconds(0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/** Har 30 soniyada yangilanadigan "hozir" (render ichida Date.now() chaqirilmaydi). */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const card = "rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:ring-0";
const Muted = ({ children }: { children: React.ReactNode }) => <p className="text-small text-fg-muted">{children}</p>;

/** Xabar qutisi: muvaffaqiyat / ogohlantirish / xato. */
function Note({ tone, children, role = "status" }: { tone: "success" | "warning" | "danger" | "neutral"; children: React.ReactNode; role?: "status" | "alert" }) {
  const map = {
    success: "bg-tint-mint text-ink-mint",
    warning: "bg-tint-sun text-ink-sun",
    danger: "bg-tint-rose text-ink-rose",
    neutral: "bg-surface-2 text-fg",
  } as const;
  return (
    <div role={role} className={cn("rounded-[14px] p-3 text-small font-semibold max:rounded-none max:border-2 max:border-fg", map[tone])}>
      {children}
    </div>
  );
}

// ───────────── Kirim kiritish ─────────────

function RecordForm({ prefill, onDone, onGoReview }: { prefill: number | null; onDone: () => void; onGoReview: () => void }) {
  const t = useTranslations("staff.admin.incomes.form");
  const [amount, setAmount] = useState("");
  const [time, setTime] = useState(nowLocal);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<RecordResult | null>(null);
  const [seenPrefill, setSeenPrefill] = useState<number | null>(null);

  if (prefill !== seenPrefill) {
    setSeenPrefill(prefill);
    if (prefill) {
      setAmount(formatUzs(prefill));
      setResult(null);
      setErr("");
    }
  }

  const submit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const n = parseSom(amount);
    if (!n) return setErr(t("errAmount"));
    const at = time ? new Date(time) : new Date();
    if (Number.isNaN(at.getTime())) return setErr(t("errTime"));
    setBusy(true);
    setErr("");
    const r = await apiPost<RecordResult>("/admin/incomes", { amount: n, receivedAt: at.toISOString(), requestId });
    setBusy(false);
    if (!r.ok) {
      // Tarmoq xatosida o'sha requestId saqlanadi — qayta bosilsa ikki marta yozilmaydi
      return setErr(r.message);
    }
    setResult(r.data);
    setRequestId(crypto.randomUUID());
    setAmount("");
    setTime(nowLocal());
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate data-testid="income-form">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_230px_auto] md:items-end">
        <Field label={t("amount")}>
          <input
            id="income-amount"
            className={cn(inputCls, "text-h2 font-bold tabular-nums")}
            inputMode="numeric"
            autoComplete="off"
            placeholder="50 037"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-describedby="income-help"
          />
        </Field>
        <Field label={t("time")}>
          <input type="datetime-local" className={inputCls} value={time} max={nowLocal()} onChange={(e) => setTime(e.target.value)} />
        </Field>
        <button type="submit" className={cn(primaryBtn, "md:mb-0")} disabled={busy || !amount.trim()}>
          {busy ? <Icon name="spinner" size={20} className="animate-spin" /> : <Icon name="plus" size={20} />}
          {busy ? t("submitting") : t("submit")}
        </button>
      </div>
      <p id="income-help" className="text-small text-fg-muted">
        {t("help")}
      </p>
      {err ? (
        <Note tone="danger" role="alert">
          {err}
        </Note>
      ) : null}
      {result ? <ResultNote r={result} onGoReview={onGoReview} /> : null}
    </form>
  );
}

function ResultNote({ r, onGoReview }: { r: RecordResult; onGoReview: () => void }) {
  const t = useTranslations("staff.admin.incomes.result");
  if (r.result === "MATCH" || r.result === "LATE_MATCH") {
    return (
      <Note tone="success">
        <span className="inline-flex items-start gap-2">
          <Icon name="check" size={18} className="mt-0.5 shrink-0" />
          <span>{t(r.result === "LATE_MATCH" ? "lateMatched" : "matched", { username: r.username, amount: formatUzs(r.credited), balance: formatUzs(r.balanceUzs) })}</span>
        </span>
      </Note>
    );
  }
  if (r.result === "DUPLICATE") return <Note tone="neutral">{t("duplicate")}</Note>;
  if (r.result !== "REVIEW") return null;
  return (
    <Note tone="warning">
      <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="min-w-0 flex-1">{t("review", { reason: r.reasonText })}</span>
        <button type="button" className={smallBtn} onClick={onGoReview}>
          {t("goReview")}
          <Icon name="arrow-right" size={18} />
        </button>
      </span>
    </Note>
  );
}

// ───────────── Kutilayotgan to'lovlar ─────────────

function PendingList({ items, onPick }: { items: Overview["pending"]; onPick: (amount: number) => void }) {
  const t = useTranslations("staff.admin.incomes.pending");
  const now = useNow();
  if (!items.length) return <Muted>{t("empty")}</Muted>;
  return (
    <>
      <Muted>{t("hint")}</Muted>
      <ul className={cn(card, "mt-3 divide-y divide-line p-0 max:divide-y-2 max:divide-fg")} data-testid="pending-list">
        {items.map((p) => {
          const left = Math.max(0, Math.ceil((new Date(p.expiresAt).getTime() - Math.max(now, new Date(p.createdAt).getTime())) / 60_000));
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <span className="text-h3 font-bold tabular-nums">{t("sum", { sum: formatUzs(p.amount) })}</span>
              <span className="text-small font-semibold">@{p.username}</span>
              <Badge tone={left <= 5 ? "warning" : "neutral"} icon="timer">
                {t("left", { n: left })}
              </Badge>
              <button type="button" className={cn(smallBtn, "ml-auto")} onClick={() => onPick(p.amount)}>
                {t("arrived")}
                <Icon name="arrow-right" size={18} />
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// ───────────── Ko'rib chiqish ─────────────

function ReviewCard({ item, onChanged }: { item: ReviewItem; onChanged: () => void }) {
  const t = useTranslations("staff.admin.incomes.review");
  const tc = useTranslations("staff.common");
  const tp = useTranslations("staff.admin.incomes.pending");
  const [username, setUsername] = useState("");
  const [credit, setCredit] = useState(formatUzs(item.suggestedCredit));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [askIgnore, setAskIgnore] = useState(false);

  const assign = async () => {
    const n = parseSom(credit);
    if (!username.trim()) return setErr(t("errUser"));
    if (!n) return setErr(t("errCredit"));
    setBusy(true);
    setErr("");
    const r = await apiPost(`/admin/incomes/${item.id}/assign`, { username: username.trim().replace(/^@/, ""), amount: n });
    setBusy(false);
    if (!r.ok) return setErr(r.status === 404 ? t("userNotFound") : r.message);
    onChanged();
  };

  const ignore = async () => {
    setBusy(true);
    setErr("");
    const r = await apiPost(`/admin/incomes/${item.id}/ignore`, { note: "admin: Izlan'ga tegishli emas" });
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    onChanged();
  };

  return (
    <li className={card} data-testid="review-card">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="text-h2 font-bold tabular-nums">{tp("sum", { sum: formatUzs(item.amount) })}</span>
        <span className="text-small text-fg-muted tabular-nums">{fmtTime(item.receivedAt)}</span>
      </div>
      <p className="mt-1 text-small font-semibold text-ink-rose">{item.reasonText ?? t("noReason")}</p>
      {item.similar.length ? (
        <div className="mt-3">
          <p className="text-small font-semibold text-fg-muted">{t("similar")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {item.similar.map((s, i) => (
              <button
                key={`${s.username}-${i}`}
                type="button"
                className={smallBtn}
                aria-pressed={username === s.username}
                onClick={() => setUsername(s.username)}
              >
                @{s.username} · <span className="tabular-nums">{formatUzs(s.amount)}</span> ·{" "}
                {s.status === "PAID" ? t("sPaid") : s.status === "PENDING" ? t("sPending") : t("sClosed")}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_auto] sm:items-end">
        <Field label={t("to")}>
          <input className={inputCls} value={username} placeholder="ali_valiyev" autoComplete="off" onChange={(e) => setUsername(e.target.value)} />
        </Field>
        <Field label={t("credit")}>
          <input className={cn(inputCls, "tabular-nums")} inputMode="numeric" value={credit} onChange={(e) => setCredit(e.target.value)} />
        </Field>
        <button type="button" className={primaryBtn} disabled={busy} onClick={assign}>
          {t("assign")}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {askIgnore ? (
          <>
            <span className="text-small font-semibold">{t("ignoreAsk")}</span>
            <button type="button" className={cn(smallBtn, "text-danger-700")} disabled={busy} onClick={ignore}>
              {t("ignoreYes")}
            </button>
            <button type="button" className={smallBtn} onClick={() => setAskIgnore(false)}>
              {tc("no")}
            </button>
          </>
        ) : (
          <button type="button" className={smallBtn} onClick={() => setAskIgnore(true)}>
            {t("ignore")}
          </button>
        )}
      </div>
      {err ? (
        <div className="mt-3">
          <Note tone="danger" role="alert">
            {err}
          </Note>
        </div>
      ) : null}
    </li>
  );
}

// ───────────── Oxirgi kirimlar ─────────────

function RecentList({ items }: { items: Overview["recent"] }) {
  const t = useTranslations("staff.admin.incomes.recent");
  const ts = useTranslations("staff.admin.incomes.status");
  const tp = useTranslations("staff.admin.incomes.pending");
  if (!items.length) return <Muted>{t("empty")}</Muted>;
  const who = (r: Overview["recent"][number]) => (
    <>
      {r.username ? `@${r.username}` : "—"}
      {r.creditedAmount ? <span className="text-fg-muted tabular-nums"> (+{formatUzs(r.creditedAmount)})</span> : null}
    </>
  );
  const src = (s: string) => (s === "admin" ? t("manual") : s);
  return (
    <>
      {/* Desktop: jadval */}
      <div className={cn(card, "hidden overflow-hidden p-0 md:block")}>
        <table className="w-full text-left text-small" data-testid="recent-table">
          <thead className="border-b border-line text-caption font-semibold text-fg-muted max:border-b-2 max:border-fg max:text-fg">
            <tr>
              <th scope="col" className="px-4 py-3">
                {t("time")}
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                {t("amount")}
              </th>
              <th scope="col" className="px-4 py-3">
                {t("status")}
              </th>
              <th scope="col" className="px-4 py-3">
                {t("to")}
              </th>
              <th scope="col" className="px-4 py-3">
                {t("source")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line max:divide-y-2 max:divide-fg">
            {items.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums text-fg-muted">{fmtTime(r.receivedAt)}</td>
                <td className="px-4 py-3 text-right text-body font-semibold tabular-nums">{formatUzs(r.amount)}</td>
                <td className="px-4 py-3">
                  <Badge tone={STATUS_TONE[r.status]}>{ts(r.status)}</Badge>
                </td>
                <td className="px-4 py-3">{who(r)}</td>
                <td className="px-4 py-3 text-fg-muted">{src(r.source)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Mobil: kartalar */}
      <ul className="space-y-2 md:hidden">
        {items.map((r) => (
          <li key={r.id} className={card}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-h3 font-bold tabular-nums">{tp("sum", { sum: formatUzs(r.amount) })}</span>
              <Badge tone={STATUS_TONE[r.status]}>{ts(r.status)}</Badge>
            </div>
            <p className="mt-1 break-all text-small">{who(r)}</p>
            <p className="mt-0.5 text-small text-fg-muted tabular-nums">
              {fmtTime(r.receivedAt)} · {src(r.source)}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

// ───────────── Oylik hisobot ─────────────

function thisMonth() {
  // Toshkent (UTC+5) bo'yicha joriy oy
  return new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 7);
}

function ReportBox() {
  const t = useTranslations("staff.admin.incomes.report");
  const [month, setMonth] = useState(thisMonth);
  const [data, setData] = useState<Report | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  const load = useCallback(async (m: string) => {
    const r = await apiGetJson<Report>(`/admin/incomes/report?month=${encodeURIComponent(m)}`);
    if (!r.ok) {
      setError(r.message);
      setStatus("error");
      return;
    }
    setData(r.data);
    setStatus("ready");
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(month), 0);
    return () => clearTimeout(t);
  }, [load, month]);

  return (
    <div className="space-y-4" data-testid="income-report">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Muted>{t("hint")}</Muted>
        <div className="w-full sm:w-[220px]">
          <Field label={t("month")}>
            <input
              type="month"
              className={inputCls}
              value={month}
              max={thisMonth()}
              onChange={(e) => {
                if (!e.target.value) return;
                setStatus("loading");
                setMonth(e.target.value);
              }}
            />
          </Field>
        </div>
      </div>
      <LoadState
        status={status}
        error={error}
        onRetry={() => {
          setStatus("loading");
          void load(month);
        }}
      />
      {status === "ready" && data ? (
        <>
          <dl className="grid gap-3 sm:grid-cols-3">
            <ReportStat label={t("sales")} sum={data.credited.sum} unit={t("sumPayments", { n: data.credited.count })} tone="brand" />
            <ReportStat label={t("unresolved")} sum={data.review.sum} unit={t("sumCount", { n: data.review.count })} />
            <ReportStat label={t("ignored")} sum={data.ignored.sum} unit={t("sumCount", { n: data.ignored.count })} muted />
          </dl>
          {data.credited.sum !== data.credited.creditedSum ? (
            <Muted>
              {t("credited", { sum: formatUzs(data.credited.creditedSum) })}
            </Muted>
          ) : null}
          {data.days.length ? (
            <div className={cn(card, "overflow-hidden p-0")}>
              <table className="w-full text-left text-small">
                <thead className="border-b border-line text-caption font-semibold text-fg-muted max:border-b-2 max:border-fg max:text-fg">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      {t("day")}
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      {t("payments")}
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      {t("amount")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line max:divide-y-2 max:divide-fg">
                  {data.days.map((d) => (
                    <tr key={d.day}>
                      <td className="px-4 py-3 font-semibold tabular-nums">{d.day.split("-").reverse().join(".")}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{d.count}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatUzs(d.sum)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Muted>{t("empty")}</Muted>
          )}
        </>
      ) : null}
    </div>
  );
}

function ReportStat({ label, sum, unit, tone, muted }: { label: string; sum: number; unit: string; tone?: "brand"; muted?: boolean }) {
  return (
    <div className={cn(card, tone === "brand" && "bg-brand-50 ring-brand-200 max:bg-brand-300", muted && "bg-surface-2 shadow-none")}>
      <dt className="text-small font-semibold text-fg-muted max:text-fg">{label}</dt>
      <dd className="mt-1 text-h1 font-bold tabular-nums">{formatUzs(sum)}</dd>
      <dd className="text-small text-fg-muted">
        {unit}
      </dd>
    </div>
  );
}

// ───────────── Sahifa ─────────────

function TabLabel({ text, n, tone }: { text: string; n?: number; tone?: BadgeTone }) {
  return (
    <span className="inline-flex items-center gap-2">
      {text}
      {n ? (
        <Badge tone={tone ?? "neutral"} className="tabular-nums">
          {n}
        </Badge>
      ) : null}
    </span>
  );
}

/**
 * Kirimlar (docs/ustoz-admin U5.3): tepada ixcham kiritish formasi, ostida bo'limlar (Kutayotganlar / Ko'rib chiqish /
 * Oxirgi kirimlar / Oylik hisobot). `?tab=review|report|recent` bilan to'g'ridan-to'g'ri ochiladi. Mantiq o'zgarmagan:
 * 15 soniyalik yangilanish, requestId bilan ikki marta yozilmaslik.
 */
export function IncomesManager() {
  const t = useTranslations("staff.admin.incomes");
  const searchParams = useSearchParams();
  const [tab, setTabState] = useState<Tab>(() => {
    const q = searchParams.get("tab") as Tab | null;
    return q && TABS.includes(q) ? q : "pending";
  });
  const [overview, setOverview] = useState<Overview | null>(null);
  const [review, setReview] = useState<ReviewItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [prefill, setPrefill] = useState<number | null>(null);
  const [reportKey, setReportKey] = useState(0);

  const setTab = (next: Tab) => {
    setTabState(next);
    const url = new URL(window.location.href);
    if (next === "pending") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(window.history.state, "", url);
  };

  const load = useCallback(async (quiet = false) => {
    const [o, r] = await Promise.all([apiGetJson<Overview>("/admin/incomes"), apiGetJson<ReviewItem[]>("/admin/incomes/review")]);
    if (!o.ok || !r.ok) {
      if (!quiet) {
        setError((!o.ok && o.message) || (!r.ok && r.message) || "");
        setStatus("error");
      }
      return;
    }
    setOverview(o.data);
    setReview(r.data);
    setStatus("ready");
  }, []);

  useEffect(() => {
    // Birinchi yuklash ham taymer orqali (effect ichida sinxron setState yo'q)
    const first = setTimeout(() => void load(), 0);
    const id = setInterval(() => void load(true), 15_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [load]);

  const changed = () => {
    void load(true);
    setReportKey((k) => k + 1);
  };

  const listOrState = (content: React.ReactNode) =>
    status === "ready" ? (
      content
    ) : (
      <LoadState
        status={status}
        error={error}
        onRetry={() => {
          setStatus("loading");
          void load();
        }}
      />
    );

  return (
    <div className="space-y-6">
      <Panel title={t("form.title")}>
        <RecordForm
          prefill={prefill}
          onDone={() => {
            setPrefill(null);
            changed();
          }}
          onGoReview={() => setTab("review")}
        />
      </Panel>

      <Tabs
        label={t("tabs.label")}
        listClassName="grid grid-cols-2 md:flex"
        value={tab}
        onValueChange={(v) => setTab(v as Tab)}
        items={[
          {
            value: "pending",
            label: <TabLabel text={t("tabs.pending")} n={overview?.pending.length} />,
            content: listOrState(
              <PendingList
                items={overview?.pending ?? []}
                onPick={(a) => {
                  setPrefill(a);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  setTimeout(() => document.getElementById("income-amount")?.focus({ preventScroll: true }), 300);
                }}
              />,
            ),
          },
          {
            value: "review",
            label: <TabLabel text={t("tabs.review")} n={review.length} tone="danger" />,
            content: listOrState(
              review.length ? (
                <>
                  <Muted>{t("review.hint")}</Muted>
                  <ul className="mt-3 space-y-3">
                    {review.map((it) => (
                      <ReviewCard key={it.id} item={it} onChanged={changed} />
                    ))}
                  </ul>
                </>
              ) : (
                <div className="flex items-center gap-3 rounded-card bg-tint-mint p-4 text-ink-mint max:rounded-none max:border-[3px] max:border-fg">
                  <Icon name="check" size={20} />
                  <span className="text-small font-semibold">{t("review.allDone")}</span>
                </div>
              ),
            ),
          },
          { value: "recent", label: <TabLabel text={t("tabs.recent")} />, content: listOrState(<RecentList items={overview?.recent ?? []} />) },
          { value: "report", label: <TabLabel text={t("tabs.report")} />, content: <ReportBox key={reportKey} /> },
        ]}
      />
    </div>
  );
}
