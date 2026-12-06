"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icon";
import { Badge, Button } from "@/components/ui-v2";
import { cn } from "@/lib/cn";
import { NotebookTools } from "@/features/notebook/player/NotebookTools";
import { XpResult } from "@/features/profile/xp";
import type { XpAward } from "@/features/profile/types";
import { AskQuestion } from "@/features/classroom/AskQuestion";
import { LessonLocationContext } from "../blocks/grammar-context";
import { Board, type BoardStrokes } from "../board/Board";
import type { Stroke } from "../board/geometry";
import { PageView } from "../PageView";
import type { AnswerResult, PlayerView } from "../types";

export type PlayerAdapter = {
  answer(blockId: string, payload: Record<string, unknown>): Promise<{ result: AnswerResult; view?: PlayerView } | null>;
  complete(): Promise<{ ok: boolean; firstTime?: boolean; xp?: XpAward | null; achievements?: { slug: string; name: string }[] }>;
  /** Sahifa ochib ko'rildi (faqat o'quvchi rejimida; preview'da yo'q). */
  visit?(pageId: string): Promise<boolean>;
};

type Props = {
  initial: PlayerView;
  adapter: PlayerAdapter;
  /** "Mavzuga qaytish" havolasi */
  backHref: string;
  /** Havola matni (standart: "Mavzuga qaytish") */
  backLabel?: string;
  /** Preview rejimi: ustoz uchun belgi */
  preview?: boolean;
  /** Berilsa, "orqaga" havola emas, tugma bo'ladi (muharrir ichidagi preview) */
  onBack?: () => void;
  /** Daftar vositalari (eslatma, saqlash, lug'at). Faqat o'quvchi rejimida. */
  notebook?: boolean;
  /** `?page=` orqali kelgan sahifa (Saqlanganlar/Daftardan qaytish). Faqat ochiq sahifalar ichida. */
  startPageId?: string;
  /** Ustoz sinfda ko'rsatmoqda: eslatmalar paneli, doska yozuvlari saqlanadi, sahna har doim 16:9. */
  presenter?: {
    notes: Record<string, string>;
    board?: BoardStrokes;
    onSaveBoard: (pageId: string, strokes: Stroke[]) => Promise<boolean>;
    /** Yuqori qatordagi qo'shimcha belgi (masalan: "Nashr versiyasi") */
    badge?: ReactNode;
    backLabel?: string;
  };
};

/* Pleer qobig'i (v2, Qism 4.4 / U4.5): sahifa kontenti (PageView, bloklar) o'zgarmaydi. */
const backCls =
  "-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-[12px] px-2 text-body font-semibold text-fg transition-colors hover:bg-surface-2 max:rounded-none max:hover:bg-brand-100";
const toolCls =
  "inline-flex min-h-11 items-center gap-2 rounded-[12px] px-4 text-small font-semibold transition-colors max:rounded-none max:border-2 max:border-fg";

const GATE_HINT = {
  answered: "Davom etish uchun savol(lar)ga javob bering",
  correct: "Davom etish uchun savol(lar)ga to'g'ri javob bering",
} as const;

export function LessonPlayer({ initial, adapter, backHref, preview, onBack, notebook, startPageId, presenter, backLabel }: Props) {
  const [view, setView] = useState(initial);
  // Aniq sahifa so'ralgan bo'lsa shu sahifadan; aks holda oxirgi tasdiqlangan sahifadan davom etamiz (faqat ochiq sahifalar ichida)
  const [index, setIndex] = useState(() => {
    const wanted = startPageId ? initial.pages.findIndex((p) => p.id === startPageId) : -1;
    if (wanted >= 0 && wanted < initial.unlocked) return wanted;
    const last = initial.lastPageIndex ?? 0;
    return Math.max(0, Math.min(last, initial.unlocked - 1, initial.totalPages - 1));
  });
  const [busy, setBusy] = useState(false);
  const [completion, setCompletion] = useState<{ firstTime?: boolean; xp?: XpAward | null; achievements?: { slug: string; name: string }[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visited, setVisited] = useState<Set<string>>(() => new Set(initial.visitedPageIds ?? []));
  const [boardOn, setBoardOn] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const sent = useRef<Set<string>>(new Set(initial.visitedPageIds ?? []));

  const page = view.pages[Math.min(index, view.pages.length - 1)];
  const isLast = index >= view.totalPages - 1;
  const nextOpen = index + 1 < view.unlocked;

  // Sahifa ochilganda serverga "ko'rildi" deb yozamiz (har sahifa uchun bir marta). Bu tugatish EMAS.
  useEffect(() => {
    if (preview || !adapter.visit || !page || sent.current.has(page.id)) return;
    sent.current.add(page.id);
    const id = page.id;
    adapter.visit(id).then((ok) => {
      if (ok) setVisited((s) => new Set(s).add(id));
      else sent.current.delete(id);
    });
  }, [page, adapter, preview]);

  const onAnswer = useCallback(
    async (blockId: string, payload: Record<string, unknown>) => {
      setError(null);
      const res = await adapter.answer(blockId, payload);
      if (!res) {
        setError("Javobni yuborib bo'lmadi. Qayta urinib ko'ring");
        return null;
      }
      if (res.view) setView(res.view);
      return res.result;
    },
    [adapter],
  );

  const finish = async () => {
    setBusy(true);
    const res = await adapter.complete();
    setBusy(false);
    if (res.ok) {
      setView((v) => ({ ...v, completed: true }));
      // XP faqat server qaytargan haqiqiy natija bo'yicha ko'rsatiladi (preview'da yo'q)
      if (!preview) setCompletion({ firstTime: res.firstTime, xp: res.xp, achievements: res.achievements });
    }
    else setError("Darsni yakunlab bo'lmadi");
  };

  const seen = visited.size;
  const required = view.progress?.required;

  const prevPage = () => setIndex((i) => Math.max(0, i - 1));
  const nextPage = () => setIndex((i) => (i + 1 < view.unlocked ? i + 1 : i));
  const note = presenter?.notes[page.id]?.trim() ?? "";

  return (
    <div ref={rootRef} className="mx-auto max-w-[1280px] px-3 py-5 min-[400px]:px-4 sm:px-8 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {onBack ? (
          <button type="button" onClick={onBack} className={backCls}>
            <Icon name="arrow-left" size={20} />
            {presenter?.backLabel ?? "Muharrirga qaytish"}
          </button>
        ) : (
          <Link href={backHref} className={backCls}>
            <Icon name="arrow-left" size={20} />
            {backLabel ?? "Mavzuga qaytish"}
          </Link>
        )}
        {presenter?.badge ?? (preview ? <Badge tone="brand" icon="eye">Ko&apos;rib chiqish</Badge> : null)}
        {!preview && view.review ? <Badge tone="accent">Qayta ko&apos;rib chiqish · natija saqlangan</Badge> : null}
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <h1 className="min-w-0 break-words text-h1 sm:text-[34px] sm:leading-tight">{view.lesson.title}</h1>
        <p className="mt-1.5 shrink-0 text-small font-semibold tabular-nums text-fg-muted max:text-fg">
          {index + 1} / {view.totalPages}
        </p>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {Array.from({ length: view.totalPages }, (_, i) => {
          const pid = view.pages[i]?.id;
          const isVisited = pid ? visited.has(pid) : false;
          return (
            <div
              key={i}
              className={cn(
                "h-2 flex-1 rounded-full max:h-2.5 max:rounded-none max:border-2 max:border-fg",
                i === index ? "bg-brand-500 max:bg-brand-300" : isVisited ? "bg-brand-300 max:bg-fg" : i < view.unlocked ? "bg-line max:bg-surface-2" : "bg-line/50 max:bg-surface",
              )}
            />
          );
        })}
      </div>
      {/* Ko'rib chiqish progressi, majburiy topshiriqlar va tugatish — alohida ko'rsatkichlar */}
      {!preview ? (
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-small text-fg-muted" data-testid="lesson-progress">
          <span>
            {seen} / {view.totalPages} sahifa ko&apos;rildi
          </span>
          {required && required.total > 0 ? (
            <span>
              Majburiy topshiriqlar: {required.done} / {required.total}
            </span>
          ) : null}
          <span className={view.completed ? "font-semibold text-success" : undefined}>{view.completed ? "Dars tugatilgan ✓" : "Dars hali tugatilmagan"}</span>
        </p>
      ) : null}
      {notebook && !preview ? <NotebookTools lessonId={view.lesson.id} page={{ id: page.id, title: page.title }} /> : null}

      {/* Dars vositalari: doska (hamma uchun), ustozga savol (sinf darsi), ustoz eslatmalari (taqdimot) */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setBoardOn(true)}
          data-testid="board-open"
          className={cn(toolCls, "bg-brand-300 text-fg-on-brand hover:bg-brand-200 max:shadow-[3px_3px_0_0_var(--color-fg)]")}
          title="Darsni to'xtatib, ustidan chizish"
        >
          <Icon name="pen" size={18} />
          Doska
        </button>
        {presenter ? (
          <button
            type="button"
            aria-expanded={notesOpen}
            onClick={() => setNotesOpen((v) => !v)}
            data-testid="notes-toggle"
            className={cn(toolCls, notesOpen ? "bg-fg text-fg-inverse" : "bg-surface text-fg ring-1 ring-inset ring-line-strong hover:bg-surface-2 max:ring-0 max:hover:bg-brand-100")}
          >
            <Icon name="note" size={18} />
            {notesOpen ? "Eslatmani yashirish" : "Ustoz eslatmasi"}
            {note && !notesOpen ? <span className="inline-block size-2.5 rounded-full bg-danger" aria-label="(bor)" /> : null}
          </button>
        ) : null}
        {!preview && view.classroom ? (
          <AskQuestion lessonId={view.lesson.id} page={{ id: page.id, index, title: page.title }} classroom={view.classroom} />
        ) : null}
      </div>
      {presenter && notesOpen ? (
        <aside
          className="mt-3 rounded-[16px] bg-surface p-4 ring-1 ring-inset ring-line max:rounded-none max:border-2 max:border-dashed max:border-fg max:ring-0"
          aria-label="Ustoz eslatmasi"
          data-testid="notes-panel"
        >
          <p className="text-small font-semibold text-fg-muted">Faqat sizga · {index + 1}-sahifa</p>
          <p className="mt-1 whitespace-pre-line break-words text-body">{note || "Bu sahifaga eslatma yozilmagan. Muharrirda sahifa sozlamalaridan qo'shing."}</p>
        </aside>
      ) : null}

      <div className="mt-5">
        {page.title ? <p className="mb-2 text-small font-semibold text-fg-muted">{page.title}</p> : null}
        <LessonLocationContext.Provider value={{ lessonId: view.lesson.id, pageId: page.id, surface: preview ? "preview" : "student" }}>
          <PageView key={page.id} blocks={page.blocks} mode="play" attempts={view.attempts} onAnswer={onAnswer} forceStage={!!presenter} />
        </LessonLocationContext.Provider>
      </div>

      {error ? (
        <p role="alert" className="mt-4 rounded-[14px] bg-danger/10 p-3 text-small font-semibold text-danger-700 max:rounded-none max:border-2 max:border-fg">
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" iconLeft="chevron-left" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          Oldingi
        </Button>
        {!nextOpen && !isLast && page.gate !== "free" ? (
          <p className="order-last w-full text-right text-small text-fg-muted sm:order-none sm:w-auto sm:max-w-xs">{GATE_HINT[page.gate]}</p>
        ) : null}
        {!isLast ? (
          <Button iconRight="chevron-right" disabled={!nextOpen} onClick={() => setIndex(index + 1)}>
            Keyingi
          </Button>
        ) : view.completed ? (
          <Button asChild>
            <Link href={backHref}>
              <Icon name="check" size={20} />
              Dars tugadi
            </Link>
          </Button>
        ) : (
          <Button disabled={!view.allDone} loading={busy} onClick={finish}>
            Darsni yakunlash
          </Button>
        )}
      </div>
      {completion && <XpResult award={completion.xp} firstTime={completion.firstTime} kind="lesson" badges={completion.achievements} />}
      {isLast && !view.allDone && page.gate !== "free" ? <p className="mt-3 text-right text-small text-fg-muted">{GATE_HINT[page.gate]}</p> : null}

      <Board
        active={boardOn}
        onClose={() => setBoardOn(false)}
        rootRef={rootRef}
        pageId={page.id}
        pageLabel={`${index + 1} / ${view.totalPages}`}
        onPrev={prevPage}
        onNext={nextPage}
        canPrev={index > 0}
        canNext={index + 1 < view.unlocked}
        initial={presenter?.board}
        onSave={presenter?.onSaveBoard}
      />
    </div>
  );
}
