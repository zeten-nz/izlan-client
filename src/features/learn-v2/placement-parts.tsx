"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button, Card, ProgressBar } from "@/components/ui-v2";
import { cn } from "@/lib/cn";

/**
 * Daraja testi ekranining umumiy qismlari: o'quvchi testi (PlacementV2) va mehmon testi (GuestPlacement) bir xil ko'rinadi.
 */

const LETTERS = ["A", "B", "C", "D"];

export function Alert({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-chip bg-danger/10 px-3 py-2.5 text-small text-danger-700">
      <Icon name="info" size={18} className="mt-px shrink-0" />
      {children}
    </p>
  );
}

export type QuestionScreenProps = {
  question: { id: string; prompt: string; instruction: string; options: string[] };
  /** Savol tepasidagi yorliq: "Darajani aniqlash · A2 bosqichi" */
  label: string;
  /** "7/20" yoki "7" */
  counter: string;
  /** 0..100 */
  progress: number;
  closeHref: string;
  closeLabel: string;
  last?: boolean;
  busy: boolean;
  error: string;
  onSubmit: (choice: number) => void;
};

/**
 * Fokus rejimidagi savol: yuqorida yopish + progress, A–D variantlar (A–D / 1–4 / Enter klaviaturasi),
 * pastda katta "Tasdiqlash". Tanlov savol almashganda tozalanadi (`key={question.id}` bilan ishlating).
 */
export function QuestionScreen({ question, label, counter, progress, closeHref, closeLabel, last, busy, error, onSubmit }: QuestionScreenProps) {
  const t = useTranslations("placement");
  const [selected, setSelected] = useState<number | null>(null);
  const submit = useCallback(() => {
    if (selected === null || busy) return;
    onSubmit(selected);
  }, [selected, busy, onSubmit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const i = ["a", "b", "c", "d"].indexOf(k);
      const n = ["1", "2", "3", "4"].indexOf(k);
      if ((i >= 0 && i < question.options.length) || (n >= 0 && n < question.options.length)) setSelected(i >= 0 ? i : n);
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) submit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [question.options.length, submit]);

  const parts = question.prompt.split("_____");
  return (
    <div className="mx-auto flex min-h-dvh max-w-[640px] flex-col px-4" data-testid="placement-v2">
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-canvas/95 py-3 backdrop-blur">
        <Link href={closeHref} aria-label={closeLabel} className="grid size-10 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg">
          <Icon name="close" size={22} />
        </Link>
        <ProgressBar value={progress} label={t("progress")} />
        <span className="shrink-0 text-small font-semibold tabular-nums text-fg-muted" aria-live="polite">
          {counter}
        </span>
      </div>

      <div className="flex-1 pb-6 pt-4">
        <p className="text-small font-semibold text-brand-700">{label}</p>
        <p className="mt-1 text-small text-fg-muted">{question.instruction}</p>
        <h1 id="q" className="mt-4 text-h1 leading-snug">
          {parts.length > 1 ? (
            <>
              {parts[0]}
              <span className="mx-1 inline-block min-w-16 border-b-[3px] border-fg-subtle align-baseline">&nbsp;</span>
              {parts[1]}
            </>
          ) : (
            question.prompt
          )}
        </h1>

        <div role="radiogroup" aria-labelledby="q" className="mt-6 grid gap-3">
          {question.options.map((o, i) => (
            <button
              key={`${question.id}-${i}`}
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

      <div className="sticky bottom-0 -mx-4 border-t border-line bg-surface px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
        <Button size="lg" block onClick={submit} disabled={selected === null} loading={busy}>
          {last ? t("finish") : t("confirm")}
        </Button>
        <p className="mt-2 text-center text-caption text-fg-muted">{t("answersLater")}</p>
      </div>
    </div>
  );
}

export function PerLevelCard({ perLevel }: { perLevel: Array<{ code: string; total: number; correct: number }> }) {
  const t = useTranslations("placement");
  if (perLevel.length < 2) return null;
  return (
    <Card>
      <h2 className="text-h3">{t("byLevel")}</h2>
      <ul className="mt-3 space-y-3">
        {perLevel.map((l) => {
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
  );
}

export function LevelPath({ levels, resultOrd }: { levels: Array<{ ord: number; code: string }>; resultOrd: number }) {
  const t = useTranslations("placement");
  return (
    <Card>
      <h2 className="text-h3">{t("path")}</h2>
      <ol className="mt-3 flex flex-wrap gap-2">
        {levels.map((l) => {
          const st = l.ord < resultOrd ? "done" : l.ord === resultOrd ? "current" : "future";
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
  );
}

export type WrongAnswer = {
  prompt: string;
  options: string[];
  chosenIndex: number;
  correctIndex: number;
  correctSentence: string;
  levelCode: string;
  ruleTitle: string;
};

export function WrongList({ wrong, hint }: { wrong: WrongAnswer[]; hint: string }) {
  const t = useTranslations("placement");
  if (wrong.length === 0) return null;
  return (
    <section aria-labelledby="xato-h">
      <h2 id="xato-h" className="text-h2">
        {t("mistakes", { n: wrong.length })}
      </h2>
      <p className="mt-1 text-small text-fg-muted">{hint}</p>
      <ul className="mt-3 space-y-3">
        {wrong.map((w, i) => (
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
  );
}
