"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { fmtDayTime } from "@/features/profile/format";
import { field, small, smallBase } from "./TeacherClasses";
import { KIND_LABEL, REPLY_TEMPLATES, STATUS_LABEL, fillTemplate, type QuestionGroup, type TeacherClassRow, type TeacherQuestion } from "./types";

const STATUSES = [
  { id: "open", label: "Javobsiz" },
  { id: "answered", label: "Javob berilgan" },
  { id: "resolved", label: "Yopilgan" },
  { id: "all", label: "Hammasi" },
] as const;

// SSR va brauzerda bir xil natija (hydration mos kelishi uchun), Asia/Tashkent
const fmt = fmtDayTime;

/** Tayyor javob tugmalari: sinf xonasi va onlayn guruh havolasi bo'lsa o'zi qo'yiladi. */
function Templates({ ctx, onPick }: { ctx: { room: string; link: string }; onPick: (text: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Tayyor javoblar">
      {REPLY_TEMPLATES.filter((t) => (t.needs === "link" ? !!ctx.link : true)).map((t) => (
        <button key={t.id} type="button" onClick={() => onPick(fillTemplate(t.text, ctx))} className="border-2 border-ink bg-paper px-2 py-1 text-xs font-bold hover:bg-acid">
          {t.label}
        </button>
      ))}
    </div>
  );
}

function ReplyBox({ initial, ctx, onSend, busy, cta }: { initial: string; ctx: { room: string; link: string }; onSend: (text: string) => void; busy: boolean; cta: string }) {
  const [text, setText] = useState(initial);
  return (
    <div className="mt-3 space-y-2">
      <Templates ctx={ctx} onPick={setText} />
      <textarea className={field} rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Javobingiz…" aria-label="Javob matni" />
      <button type="button" disabled={busy || !text.trim()} onClick={() => onSend(text)} className={cn(smallBase, "bg-ink text-paper hover:bg-acid hover:text-ink")}>
        {busy ? "…" : cta}
      </button>
    </div>
  );
}

/** Ustoz: o'quvchilar savollari. Yuqorida — qaysi sahifada nechta o'quvchi tushunmagani (eng ko'pi birinchi). */
export function TeacherInbox({
  groups,
  questions,
  classes,
  filter,
}: {
  groups: QuestionGroup[];
  questions: TeacherQuestion[];
  classes: TeacherClassRow[];
  filter: { classId: string; status: string };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openReply, setOpenReply] = useState<string | null>(null);
  const [groupReply, setGroupReply] = useState<string | null>(null);

  const go = (patch: Partial<{ classId: string; status: string }>) => {
    const next = { ...filter, ...patch };
    const sp = new URLSearchParams();
    if (next.classId) sp.set("classId", next.classId);
    if (next.status && next.status !== "open") sp.set("status", next.status);
    router.push(`/teacher/questions${sp.toString() ? `?${sp}` : ""}`);
  };

  const act = async (key: string, path: string, body: unknown = {}) => {
    setBusy(key);
    setError(null);
    const r = await apiPost(path, body);
    setBusy(null);
    if (!r.ok) setError(r.message);
    else {
      setOpenReply(null);
      setGroupReply(null);
      router.refresh();
    }
  };

  const ctxOf = (q: { classroom: { room: string; helpLink: string } }) => ({ room: q.classroom.room, link: q.classroom.helpLink });
  const selectedClass = classes.find((c) => c.id === filter.classId);
  // Guruh javobi uchun kontekst: tanlangan sinf yoki guruhdagi birinchi savolning sinfi
  const groupCtx = (g: QuestionGroup) => {
    const q = questions.find((x) => x.lessonId === g.lessonId && x.pageId === g.pageId);
    return q ? ctxOf(q) : { room: selectedClass?.room ?? "", link: "" };
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-8 sm:py-10">
      <p className="label">Ustoz paneli</p>
      <h1 className="display mt-2 text-[clamp(32px,6vw,72px)]">
        Savollar<span className="text-tomato">.</span>
      </h1>
      <p className="mt-2 max-w-2xl text-lg leading-snug">O&apos;quvchilar darsning qaysi sahifasida tushunmaganini shu yerda ko&apos;rasiz. Javobingiz o&apos;quvchining &quot;Savollarim&quot; bo&apos;limiga boradi.</p>

      <div className="mt-6 grid gap-3 border-[3px] border-ink bg-white p-3 sm:grid-cols-2 sm:p-4">
        <label className="block">
          <span className="label mb-1 block">Sinf</span>
          <select className={field} value={filter.classId} onChange={(e) => go({ classId: e.target.value })}>
            <option value="">Hamma sinflar</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.openQuestions ? ` (${c.openQuestions})` : ""}
              </option>
            ))}
          </select>
        </label>
        <div>
          <span className="label mb-1 block">Holati</span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Holati">
            {STATUSES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={filter.status === s.id}
                onClick={() => go({ status: s.id })}
                className={cn(smallBase, filter.status === s.id ? "bg-acid" : "bg-white hover:bg-paper-2")}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <p role="alert" className="mt-4 border-[3px] border-ink bg-tomato p-3 font-semibold">
          {error}
        </p>
      ) : null}

      {groups.length > 0 ? (
        <section className="mt-8" aria-labelledby="hot-pages">
          <h2 id="hot-pages" className="display-cond text-2xl sm:text-3xl">
            Qayerda tushunishmadi
          </h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {groups.map((g) => {
              const key = `${g.lessonId}:${g.pageId}`;
              return (
                <li key={key} className="border-[3px] border-ink bg-white p-3 shadow-[4px_4px_0_0_var(--color-ink)]">
                  <p className="break-words font-bold">{g.lessonTitle}</p>
                  <p className="label mt-1 break-words">
                    {g.pageIndex + 1}-sahifa{g.pageTitle ? ` · ${g.pageTitle}` : ""}
                  </p>
                  <p className="mt-2 text-lg">
                    <b className="tabular-nums">{g.students}</b> o&apos;quvchi · {g.count} savol
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Link href={`/teacher/lessons/${g.lessonId}/present`} className={small}>
                      Sinfda ko&apos;rsatish
                    </Link>
                    <button type="button" className={small} onClick={() => setGroupReply(groupReply === key ? null : key)} aria-expanded={groupReply === key}>
                      Hammasiga javob
                    </button>
                  </div>
                  {groupReply === key ? (
                    <ReplyBox
                      initial=""
                      ctx={groupCtx(g)}
                      busy={busy === key}
                      cta={`${g.count} ta savolga yuborish`}
                      onSend={(text) =>
                        act(key, `/staff/questions/group/${g.lessonId}/${encodeURIComponent(g.pageId)}/reply${filter.classId ? `?classId=${filter.classId}` : ""}`, { text })
                      }
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="mt-8" aria-labelledby="q-list">
        <h2 id="q-list" className="display-cond text-2xl sm:text-3xl">
          {STATUSES.find((s) => s.id === filter.status)?.label ?? "Savollar"} ({questions.length})
        </h2>
        {questions.length === 0 ? (
          <p className="mt-3 border-[3px] border-dashed border-ink bg-white p-5">Bu yerda hozircha savol yo&apos;q.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {questions.map((q) => (
              <li key={q.id} className="border-[3px] border-ink bg-white p-3 sm:p-4" data-testid="teacher-question">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words font-bold">
                      {q.student.name} <span className="label font-normal">@{q.student.username}</span>
                    </p>
                    <p className="label mt-1 break-words">
                      {q.classroom.name} · {q.lessonTitle} · {q.pageIndex + 1}-sahifa{q.pageTitle ? ` (${q.pageTitle})` : ""} · {fmt(q.createdAt)}
                    </p>
                  </div>
                  <span className={cn("label shrink-0 border-[3px] border-ink px-2 py-1", q.status === "OPEN" ? "bg-tomato" : q.status === "ANSWERED" ? "bg-acid" : "bg-sky")}>
                    {STATUS_LABEL[q.status]}
                  </span>
                </div>
                <p className="mt-2 break-words text-lg">
                  <b>{KIND_LABEL[q.kind]}</b>
                  {q.text ? `: ${q.text}` : ""}
                </p>
                {q.reply ? (
                  <div className="mt-2 border-l-[6px] border-acid bg-paper p-2">
                    <p className="label">
                      Javobingiz · {fmt(q.reply.at)} · {q.reply.seen ? "o'quvchi ko'rdi" : "hali ko'rmadi"}
                    </p>
                    <p className="mt-1 whitespace-pre-line break-words">{q.reply.text}</p>
                  </div>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button type="button" className={small} onClick={() => setOpenReply(openReply === q.id ? null : q.id)} aria-expanded={openReply === q.id}>
                    {q.reply ? "Javobni o'zgartirish" : "Javob yozish"}
                  </button>
                  <Link href={`/teacher/lessons/${q.lessonId}/present`} className={small}>
                    Sinfda ko&apos;rsatish
                  </Link>
                  {q.status !== "RESOLVED" ? (
                    <button type="button" className={small} disabled={busy === q.id} onClick={() => act(q.id, `/staff/questions/${q.id}/resolve`)}>
                      Yopish
                    </button>
                  ) : null}
                </div>
                {openReply === q.id ? (
                  <ReplyBox initial={q.reply?.text ?? ""} ctx={ctxOf(q)} busy={busy === q.id} cta="Yuborish" onSend={(text) => act(q.id, `/staff/questions/${q.id}/reply`, { text })} />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
