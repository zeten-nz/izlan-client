"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button, ProgressRing } from "@/components/ui-v2";
import { apiGetJson, apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { PlacementQuestionView, PlacementResultView } from "@/features/student/types";
import { Alert, LevelPath, PerLevelCard, QuestionScreen, WrongList } from "./placement-parts";

/**
 * Daraja testi — Izlan 2.0 uslubida (UI_V2). Mantiq eski PlacementRunner bilan bir xil (o'sha endpoint'lar,
 * 409 da qayta yuklash, A–D / 1–4 / Enter klaviaturasi); farqi — fokus rejimidagi ko'rinish:
 * yuqorida yopish + progress, pastda katta "Tasdiqlash" tugmasi (bir qo'l bilan bosiladi).
 */

type View = PlacementQuestionView | PlacementResultView;
export function PlacementV2({ id }: { id: string }) {
  const router = useRouter();
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState("");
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

  const submit = useCallback(
    async (choice: number) => {
      if (!view || view.status !== "IN_PROGRESS" || busy) return;
      setBusy(true);
      setError("");
      const res = await apiPost<View>(`/learning/placements/${id}/answer`, { questionId: view.question.id, choice });
      setBusy(false);
      if (!res.ok) {
        if (res.status === 409) {
          const fresh = await apiGetJson<View>(`/learning/placements/${id}`);
          if (fresh.ok) return setView(fresh.data);
        }
        return setError(res.message);
      }
      setView(res.data);
      window.scrollTo({ top: 0 });
    },
    [view, busy, id],
  );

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

  const progress = view.total ? ((view.index - 1) / view.total) * 100 : view.stage ? Math.min(95, ((view.stage.ord - 1) / view.stage.of) * 100) : 0;
  return (
    <QuestionScreen
      key={view.question.id}
      question={view.question}
      label={view.mode === "CLAIMED" ? `Daraja testi · ${view.levelCode}` : `Darajani aniqlash${view.stage ? ` · ${view.stage.code} bosqichi` : ""}`}
      counter={view.total ? `${view.index}/${view.total}` : `${view.index}`}
      progress={progress}
      closeHref="/student/directions"
      closeLabel="Testni to'xtatish (javoblar saqlanadi)"
      last={!!view.total && view.index === view.total}
      busy={busy}
      error={error}
      onSubmit={(c) => void submit(c)}
    />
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

      <PerLevelCard perLevel={view.perLevel} />
      {view.outcome !== "RETEST_LOWER" && <LevelPath levels={view.levels} resultOrd={view.resultOrd} />}
      <WrongList wrong={view.wrong} hint="Tushuntirishlar Daftar → Xatolarim bo‘limida, mavzu bo‘yicha jamlangan." />
    </div>
  );
}
