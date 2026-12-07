"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import { ROUTES } from "@/config/routes";
import { apiGetJson, apiPost } from "@/lib/api";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { KIND_LABEL, type QuestionKind, type StudentQuestion } from "./types";

const KINDS: QuestionKind[] = ["NOT_UNDERSTOOD", "WHY", "MISTAKE"];
const MAX = 500;

/**
 * Dars sahifasidan ustozga savol. Faqat ustoz sinfi orqali ochilgan darslarda ko'rinadi.
 * Shu sahifadagi oldingi savollar va ustoz javoblari ham shu yerda ko'rsatiladi.
 */
export function AskQuestion({
  lessonId,
  page,
  classroom,
}: {
  lessonId: string;
  page: { id: string; index: number; title: string };
  classroom: { name: string; teacherName: string; canAsk: boolean };
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<QuestionKind>("NOT_UNDERSTOOD");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [mine, setMine] = useState<StudentQuestion[]>([]);
  const titleId = useId();

  const load = useCallback(async () => {
    const r = await apiGetJson<{ questions: StudentQuestion[] }>(`/learning/lessons/${lessonId}/questions`);
    if (r.ok) setMine(r.data.questions);
  }, [lessonId]);

  useEffect(() => {
    let live = true;
    apiGetJson<{ questions: StudentQuestion[] }>(`/learning/lessons/${lessonId}/questions`).then((r) => {
      if (live && r.ok) setMine(r.data.questions);
    });
    return () => {
      live = false;
    };
  }, [lessonId]);

  const here = mine.filter((q) => q.pageId === page.id);
  const unreadHere = here.some((q) => q.unread);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = async () => {
    setBusy(true);
    setError(null);
    const r = await apiPost(`/learning/lessons/${lessonId}/questions`, { pageId: page.id, kind, text: text.trim() || undefined });
    setBusy(false);
    if (!r.ok) {
      setError(r.fieldErrors.text ?? r.message);
      return;
    }
    setSent(true);
    setText("");
    void load();
  };

  const resolve = async (id: string) => {
    const r = await apiPost(`/learning/questions/${id}/resolve`, {});
    if (r.ok) void load();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setSent(false);
          setError(null);
        }}
        data-testid="ask-open"
        className={cn(
          // v2 (pleer qobig'i bilan bir xil): Doska / Ustoz eslatmasi yonida
          "relative inline-flex min-h-11 items-center gap-2 rounded-[12px] px-4 text-small font-semibold text-fg ring-1 ring-inset transition-colors max:rounded-none max:border-2 max:border-fg max:ring-0",
          unreadHere ? "bg-tint-sky ring-accent hover:brightness-95" : "bg-surface ring-line-strong hover:bg-surface-2 max:hover:bg-brand-100",
        )}
      >
        <Icon name="questions" size={18} />
        Ustozga savol
        {here.length ? <span className="rounded-full bg-surface-2 px-1.5 text-caption tabular-nums max:rounded-none max:border-2 max:border-fg">{here.length}</span> : null}
        {unreadHere ? <span className="sr-only">(yangi javob bor)</span> : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          data-testid="ask-sheet"
          className="fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto border-[3px] border-b-0 border-ink bg-paper p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-6px_0_0_var(--color-ink)] sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-[440px] sm:border-b-[3px] sm:shadow-[6px_6px_0_0_var(--color-ink)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p id={titleId} className="display-cond text-xl">
                Ustozga savol
              </p>
              <p className="mt-0.5 text-sm break-words">
                {classroom.teacherName} · {classroom.name}
              </p>
              <p className="label mt-1 break-words">
                {page.index + 1}-sahifa{page.title ? ` · ${page.title}` : ""}
              </p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="shrink-0 border-[3px] border-ink bg-white px-2.5 py-1.5 text-sm font-bold hover:bg-acid">
              Yopish ✕
            </button>
          </div>

          {here.length ? (
            <ul className="mt-4 space-y-2" aria-label="Shu sahifadagi savollaringiz">
              {here.map((q) => (
                <li key={q.id} className="border-[3px] border-ink bg-white p-3 text-sm">
                  <p className="font-bold">
                    {KIND_LABEL[q.kind]}
                    {q.text ? <span className="font-normal">: {q.text}</span> : null}
                  </p>
                  {q.reply ? (
                    <div className="mt-2 border-l-[5px] border-acid bg-paper p-2">
                      <p className="label">Ustoz javobi</p>
                      <p className="mt-1 whitespace-pre-line break-words">{q.reply.text}</p>
                    </div>
                  ) : (
                    <p className="label mt-1 opacity-70">Javob kutilmoqda</p>
                  )}
                  {q.status !== "RESOLVED" && q.reply ? (
                    <button type="button" className="mt-2 border-[3px] border-ink bg-acid px-2.5 py-1 text-xs font-black uppercase" onClick={() => resolve(q.id)}>
                      Tushundim ✓
                    </button>
                  ) : q.status === "RESOLVED" ? (
                    <p className="label mt-1">Yopilgan ✓</p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}

          {!classroom.canAsk ? (
            <p className="mt-4 border-[3px] border-ink bg-white p-3 text-sm">Bu sinf arxivlangan: yangi savol yuborib bo&apos;lmaydi.</p>
          ) : sent ? (
            <div className="mt-4 border-[3px] border-ink bg-acid p-3" role="status">
              <p className="font-bold">Savol yuborildi ✓</p>
              <p className="mt-1 text-sm">Ustozingiz javob yozsa, shu yerda va &quot;Savollarim&quot; bo&apos;limida ko&apos;rasiz.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className="border-[3px] border-ink bg-white px-2.5 py-1 text-sm font-bold" onClick={() => setSent(false)}>
                  Yana savol
                </button>
                <Link href={`${ROUTES.student}/questions`} className="border-[3px] border-ink bg-white px-2.5 py-1 text-sm font-bold">
                  Savollarim →
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <fieldset>
                <legend className="label mb-2">Nima bo&apos;ldi?</legend>
                <div className="flex flex-wrap gap-2">
                  {KINDS.map((k) => (
                    <label key={k} className={cn("cursor-pointer border-[3px] border-ink px-3 py-2 text-sm font-bold", kind === k ? "bg-acid" : "bg-white hover:bg-paper-2")}>
                      <input type="radio" name="ask-kind" className="sr-only" checked={kind === k} onChange={() => setKind(k)} />
                      {KIND_LABEL[k]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="mt-3 block">
                <span className="label mb-1 block">Qaysi joyi? (ixtiyoriy)</span>
                <textarea
                  value={text}
                  maxLength={MAX}
                  rows={3}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Masalan: nega bu yerda 'is' emas 'are'?"
                  className="w-full border-[3px] border-ink bg-white px-3 py-2 outline-none focus:bg-acid/30"
                />
                <span className="label mt-1 block text-right opacity-70">
                  {text.length}/{MAX}
                </span>
              </label>
              {error ? (
                <p role="alert" className="mt-2 border-[3px] border-ink bg-tomato p-2 text-sm font-semibold">
                  {error}
                </p>
              ) : null}
              <button
                type="button"
                disabled={busy}
                onClick={send}
                data-testid="ask-send"
                className="mt-3 w-full border-[3px] border-ink bg-ink px-4 py-3 font-display font-black uppercase text-paper hover:bg-acid hover:text-ink disabled:opacity-50"
              >
                {busy ? "Yuborilmoqda…" : "Ustozga yuborish"}
              </button>
            </div>
          )}
        </div>
      ) : null}
    </>
  );
}
