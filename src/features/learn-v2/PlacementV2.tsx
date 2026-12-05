"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button, Card, ProgressBar, ProgressRing } from "@/components/ui-v2";
import { apiGetJson, apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { PlacementQuestionView, PlacementResultView } from "@/features/student/types";

/**
 * Daraja testi — Izlan 2.0 uslubida (UI_V2). Mantiq eski PlacementRunner bilan bir xil (o'sha endpoint'lar,
 * 409 da qayta yuklash, A–D / 1–4 / Enter klaviaturasi); farqi — fokus rejimidagi ko'rinish:
 * yuqorida yopish + progress, pastda katta "Tasdiqlash" tugmasi (bir qo'l bilan bosiladi).
 */

type View = PlacementQuestionView | PlacementResultView;
const LETTERS = ["A", "B", "C", "D"];

function Alert({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-chip bg-danger/10 px-3 py-2.5 text-small text-danger-700">
      <Icon name="info" size={18} className="mt-px shrink-0" />
      {children}
    </p>
  );
}

export function PlacementV2({ id }: { id: string }) {
  const router = useRouter();
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void apiGetJson<View>(`/learning/placements/${id}`).then((res) => {
      if (!alive) return;
      if (res.ok) setView(res.data);
      else if (res.status === 401) router.replace("/login");
      else setError(res.message);
    });
    return () => {
      alive = false;
    };
  }, [id, router]);

  const submit = useCallback(async () => {
    if (!view || view.status !== "IN_PROGRESS" || selected === null || busy) return;
    setBusy(true);
    setError("");
    const res = await apiPost<View>(`/learning/placements/${id}/answer`, { questionId: view.question.id, choice: selected });
    setBusy(false);
    if (!res.ok) {
      if (res.status === 409) {
        const fresh = await apiGetJson<View>(`/learning/placements/${id}`);
        if (fresh.ok) {
          setView(fresh.data);
          setSelected(null);
          return;
        }
      }
      return setError(res.message);
    }
    setSelected(null);
    setView(res.data);
    window.scrollTo({ top: 0 });
  }, [view, selected, busy, id]);

  useEffect(() => {
    if (!view || view.status !== "IN_PROGRESS") return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const i = ["a", "b", "c", "d"].indexOf(k);
      const n = ["1", "2", "3", "4"].indexOf(k);
      if (i >= 0 || n >= 0) setSelected(i >= 0 ? i : n);
      if (e.key === "Enter" && selected !== null && !(e.target instanceof HTMLButtonElement)) void submit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, selected, submit]);

  if (!view) {
    return (
      <div className="mx-auto max-w-[640px] space-y-4 px-4 py-12" data-testid="placement-v2">
        {error ? (
          <>
            <Alert>{error}</Alert>
            <Button asChild variant="secondary">
              <Link href="/student">Asosiyga qaytish</Link>
            </Button>
          </>
        ) : (
          <p className="text-small text-fg-muted">Test yuklanmoqda…</p>
        )}
      </div>
    );
  }

  if (view.status === "DONE") return <Result view={view} />;

  const parts = view.question.prompt.split("_____");
  const progress = view.total ? ((view.index - 1) / view.total) * 100 : view.stage ? Math.min(95, ((view.stage.ord - 1) / view.stage.of) * 100) : 0;
  const last = !!view.total && view.index === view.total;

  return (
    <div className="mx-auto flex min-h-dvh max-w-[640px] flex-col px-4" data-testid="placement-v2">
      {/* Yuqori panel: yopish + progress + savol raqami */}
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-canvas/95 py-3 backdrop-blur">
        <Link href="/student/directions" aria-label="Testni to'xtatish (javoblar saqlanadi)" className="grid size-10 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg">
          <Icon name="close" size={22} />
        </Link>
        <ProgressBar value={progress} label="Test jarayoni" />
        <span className="shrink-0 text-small font-semibold tabular-nums text-fg-muted" aria-live="polite">
          {view.total ? `${view.index}/${view.total}` : `${view.index}`}
        </span>
      </div>

      <div className="flex-1 pb-6 pt-4">
        <p className="text-small font-semibold text-brand-700">
          {view.mode === "CLAIMED" ? `Daraja testi · ${view.levelCode}` : `Darajani aniqlash${view.stage ? ` · ${view.stage.code} bosqichi` : ""}`}
        </p>
        <p className="mt-1 text-small text-fg-muted">{view.question.instruction}</p>
        <h1 id="q" className="mt-4 text-h1 leading-snug">
          {parts.length > 1 ? (
            <>
              {parts[0]}
              <span className="mx-1 inline-block min-w-16 border-b-[3px] border-fg-subtle align-baseline">&nbsp;</span>
              {parts[1]}
            </>
          ) : (
            view.question.prompt
          )}
        </h1>

        <div role="radiogroup" aria-labelledby="q" className="mt-6 grid gap-3">
          {view.question.options.map((o, i) => (
            <button
              key={`${view.question.id}-${i}`}
              type="button"
              role="radio"
              aria-checked={selected === i}
              onClick={() => setSelected(i)}
              className={cn(
                "flex min-h-14 items-center gap-3 rounded-card p-3 text-left text-body font-medium ring-inset transition-[box-shadow,background-color]",
                selected === i ? "bg-brand-50 ring-2 ring-brand-500" : "bg-surface ring-1 ring-line hover:ring-line-strong",
              )}
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-chip text-small font-bold",
                  selected === i ? "bg-brand-500 text-white" : "bg-surface-2 text-fg-muted",
                )}
              >
                {LETTERS[i]}
              </span>
              <span>{o}</span>
            </button>
          ))}
        </div>
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      </div>

      {/* Pastki panel: asosiy tugma bosh barmoq yetadigan joyda */}
      <div className="sticky bottom-0 -mx-4 border-t border-line bg-surface px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
        <Button size="lg" block onClick={() => void submit()} disabled={selected === null} loading={busy}>
          {last ? "Yakunlash" : "Tasdiqlash"}
        </Button>
        <p className="mt-2 text-center text-caption text-fg-muted">To‘g‘ri javoblar test oxirida ko‘rsatiladi</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Natija */

function verdict(v: PlacementResultView): { title: string; text: string; good: boolean } {
  const claimed = v.claimedCode ?? "";
  const res = v.resultCode ?? "";
  switch (v.outcome) {
    case "RETEST_LOWER":
      return { good: false, title: `${claimed} hozircha qiyinroq`, text: `Natija 45% dan past. ${res} darajasidan qayta topshirib ko‘ring.` };
    case "START_ZERO":
      return {
        good: false,
        title: `${res} ni boshidan o‘rganamiz`,
        text:
          v.scorePct < 45
            ? "Asosdan boshlaymiz — mavzular tartib bilan ochiladi."
            : "Bilimingizning bir qismi bor. Shu darajani boshidan o‘rganamiz, oldingi darajalar ochiq.",
      };
    case "REPEAT_OPEN":
      return { good: true, title: `${res} ni mustahkamlaymiz`, text: "Bu darajaning hamma darslari ochiq. Xatolaringiz Daftarda jamlangan." };
    case "ADVANCE":
      return { good: true, title: `Keyingi bosqich: ${res}`, text: `${claimed} darajasini tasdiqladingiz — ${res} dan davom etamiz.` };
    case "MASTERED":
      return { good: true, title: "Eng yuqori daraja!", text: "Yo‘nalishdagi eng yuqori darajani tasdiqladingiz. Hamma darslar ochiq." };
    case "PLACED":
      return { good: true, title: `Darajangiz: ${res}`, text: `${v.resultTitle ?? ""} — shu darajadan boshlaymiz. Oldingi darajalar ochiq.` };
  }
}

function Result({ view }: { view: PlacementResultView }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const v = verdict(view);

  async function retest() {
    setBusy(true);
    setError("");
    const res = await apiPost<{ id: string }>(`/learning/directions/${view.directionId}/placement`, { mode: "CLAIMED", levelOrd: view.resultOrd });
    if (!res.ok) {
      setBusy(false);
      return setError(res.message);
    }
    router.push(`/student/test/${res.data.id}`);
  }

  return (
    <div className="mx-auto max-w-[640px] space-y-6 px-4 py-6 pb-12" data-testid="placement-result-v2">
      <section className={cn("rounded-card p-5 text-center sm:p-6", v.good ? "bg-brand-300" : "bg-tint-sky")}>
        <ProgressRing value={view.scorePct} label={`Natija ${view.scorePct}%`} size={120} stroke={10} className="mx-auto">
          <span className="text-h1 tabular-nums">{view.scorePct}%</span>
        </ProgressRing>
        <p className="mt-2 text-small font-semibold text-fg/75">
          {view.correct} / {view.total} to‘g‘ri
        </p>
        <h1 className="mt-3 text-h1">{v.title}</h1>
        <p className="mx-auto mt-2 max-w-md text-body text-fg/80">{v.text}</p>
        <div className="mt-5 flex flex-col gap-2">
          {view.outcome === "RETEST_LOWER" && (
            <Button size="lg" block onClick={() => void retest()} loading={busy}>
              {view.resultCode} dan qayta test
            </Button>
          )}
          <Link
            href="/student/directions"
            className={cn(
              "inline-flex h-14 w-full items-center justify-center gap-2 rounded-btn text-body font-semibold transition-transform active:scale-[0.98]",
              view.outcome === "RETEST_LOWER" ? "bg-surface text-fg ring-1 ring-inset ring-line" : "bg-fg text-fg-inverse",
            )}
          >
            O‘rganishni boshlash
            <Icon name="arrow-right" size={20} />
          </Link>
        </div>
        {error && (
          <div className="mt-3 text-left">
            <Alert>{error}</Alert>
          </div>
        )}
      </section>

      {view.perLevel.length > 1 && (
        <Card>
          <h2 className="text-h3">Darajalar bo‘yicha</h2>
          <ul className="mt-3 space-y-3">
            {view.perLevel.map((l) => {
              const p = Math.round((l.correct / l.total) * 100);
              return (
                <li key={l.code} className="flex items-center gap-3">
                  <span className="w-8 text-small font-bold">{l.code}</span>
                  <ProgressBar value={p} label={`${l.code}: ${p}%`} tone={p >= 75 ? "success" : "warning"} />
                  <span className="w-12 text-right text-caption tabular-nums text-fg-muted">
                    {l.correct}/{l.total}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {view.outcome !== "RETEST_LOWER" && (
        <Card>
          <h2 className="text-h3">Yo‘lingiz</h2>
          <ol className="mt-3 flex flex-wrap gap-2">
            {view.levels.map((l) => {
              const st = l.ord < view.resultOrd ? "done" : l.ord === view.resultOrd ? "current" : "future";
              return (
                <li
                  key={l.code}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-small font-semibold",
                    st === "done" ? "bg-tint-mint text-ink-mint" : st === "current" ? "bg-fg text-fg-inverse" : "bg-surface-2 text-fg-subtle",
                  )}
                >
                  {st === "done" ? <Icon name="check" size={16} /> : st === "future" ? <Icon name="lock" size={14} /> : <Icon name="star" size={16} filled />}
                  {l.code}
                </li>
              );
            })}
          </ol>
        </Card>
      )}

      {view.wrong.length > 0 && (
        <section aria-labelledby="xato-h">
          <h2 id="xato-h" className="text-h2">
            Xatolaringiz ({view.wrong.length})
          </h2>
          <p className="mt-1 text-small text-fg-muted">Tushuntirishlar Daftar → Xatolarim bo‘limida, mavzu bo‘yicha jamlangan.</p>
          <ul className="mt-3 space-y-3">
            {view.wrong.map((w, i) => (
              <li key={i} className="rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70">
                <p className="text-caption font-semibold text-fg-muted">
                  {w.levelCode} · {w.ruleTitle}
                </p>
                <p className="mt-1 text-body font-medium">{w.prompt}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-small">
                  <span className="inline-flex items-center gap-1 rounded-chip bg-danger/10 px-2 py-1 text-danger-700 line-through">{w.options[w.chosenIndex]}</span>
                  <span className="inline-flex items-center gap-1 rounded-chip bg-success/10 px-2 py-1 font-semibold text-success-700">
                    <Icon name="check" size={14} />
                    {w.options[w.correctIndex]}
                  </span>
                </div>
                <p className="mt-2 text-small italic text-fg-muted">{w.correctSentence}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
