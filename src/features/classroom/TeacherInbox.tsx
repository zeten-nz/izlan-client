"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { Avatar, Badge, Button, EmptyState, Sheet, type BadgeTone } from "@/components/ui-v2";
import { fmtDayTime } from "@/features/profile/format";
import { ChipGroup, PageHeader, Panel, SelectField, StaffPage, TextAreaField } from "@/features/staff/ui";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { KIND_LABEL, REPLY_TEMPLATES, STATUS_LABEL, fillTemplate, type QuestionGroup, type QuestionStatus, type TeacherClassRow, type TeacherQuestion } from "./types";

type StatusFilter = "open" | "answered" | "resolved" | "all";
const STATUSES: { value: StatusFilter; label: string }[] = [
  { value: "open", label: "Javobsiz" },
  { value: "answered", label: "Javob berilgan" },
  { value: "resolved", label: "Yopilgan" },
  { value: "all", label: "Hammasi" },
];
const STATUS_TONE: Record<QuestionStatus, BadgeTone> = { OPEN: "danger", ANSWERED: "success", RESOLVED: "neutral" };

// SSR va brauzerda bir xil natija (hydration mos kelishi uchun), Asia/Tashkent
const fmt = fmtDayTime;
type Ctx = { room: string; link: string };

/** Tayyor javob chiplari: sinf xonasi va onlayn guruh havolasi bo'lsa o'zi qo'yiladi. */
function Templates({ ctx, onPick }: { ctx: Ctx; onPick: (text: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tayyor javoblar">
      {REPLY_TEMPLATES.filter((t) => (t.needs === "link" ? !!ctx.link : true)).map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onPick(fillTemplate(t.text, ctx))}
          className="inline-flex min-h-11 items-center rounded-full bg-surface-2 px-3.5 text-small font-semibold hover:bg-line max:rounded-none max:border-2 max:border-fg max:bg-surface max:hover:bg-brand-100"
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function ReplyBox({ initial, ctx, onSend, busy, cta }: { initial: string; ctx: Ctx; onSend: (text: string) => void; busy: boolean; cta: string }) {
  const [text, setText] = useState(initial);
  return (
    <div className="space-y-3">
      <Templates ctx={ctx} onPick={setText} />
      <TextAreaField label="Javob matni" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Javobingiz…" />
      <Button iconLeft="send" loading={busy} disabled={!text.trim()} onClick={() => onSend(text)}>
        {cta}
      </Button>
    </div>
  );
}

/**
 * Ustoz: o'quvchilar savollari (U3.4). Yuqorida — qaysi sahifada nechta o'quvchi tushunmagani;
 * desktop: chapda ro'yxat, o'ngda tanlangan savol va javob; mobil: savol pastdan varaqda ochiladi.
 */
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
  const [selected, setSelected] = useState<string | null>(questions[0]?.id ?? null);
  const [sheet, setSheet] = useState(false);
  const [groupReply, setGroupReply] = useState<string | null>(null);

  const go = (patch: Partial<{ classId: string; status: string }>) => {
    const next = { ...filter, ...patch };
    const sp = new URLSearchParams();
    if (next.classId) sp.set("classId", next.classId);
    if (next.status && next.status !== "open") sp.set("status", next.status);
    router.push(`/teacher/questions${sp.toString() ? `?${sp}` : ""}`);
  };

  const act = async (key: string, path: string, body: unknown = {}, done = "Yuborildi") => {
    setBusy(key);
    const r = await apiPost(path, body);
    setBusy(null);
    if (!r.ok) toast.error(r.message);
    else {
      toast.success(done);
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
  const current = questions.find((q) => q.id === selected) ?? questions[0] ?? null;
  const status = (STATUSES.some((s) => s.value === filter.status) ? filter.status : "open") as StatusFilter;

  const pick = (id: string) => {
    setSelected(id);
    if (!window.matchMedia("(min-width: 1024px)").matches) setSheet(true);
  };

  const detail = (q: TeacherQuestion, bare = false) => (
    <QuestionDetail
      key={q.id}
      q={q}
      bare={bare}
      ctx={ctxOf(q)}
      busy={busy === q.id}
      onReply={(text) => act(q.id, `/staff/questions/${q.id}/reply`, { text }, "Javob yuborildi")}
      onResolve={() => act(q.id, `/staff/questions/${q.id}/resolve`, {}, "Savol yopildi")}
    />
  );

  return (
    <StaffPage wide>
      <PageHeader title="Savollar" description={"O'quvchilar darsning qaysi sahifasida tushunmaganini shu yerda ko'rasiz. Javobingiz o'quvchining «Savollarim» bo'limiga boradi."} />

      <section aria-label="Filtr" className="flex flex-col gap-3 md:flex-row md:items-end">
        <SelectField compact label="Sinf" className="md:w-72" value={filter.classId} onChange={(e) => go({ classId: e.target.value })}>
          <option value="">Hamma sinflar</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.openQuestions ? ` (${c.openQuestions})` : ""}
            </option>
          ))}
        </SelectField>
        <ChipGroup label="Holati" value={status} options={STATUSES} onChange={(v) => go({ status: v })} />
      </section>

      {groups.length > 0 ? (
        <section className="mt-8" aria-labelledby="hot-pages">
          <h2 id="hot-pages" className="text-h2">
            Qayerda tushunishmadi
          </h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {groups.map((g) => {
              const key = `${g.lessonId}:${g.pageId}`;
              return (
                <li key={key} className="rounded-card bg-tint-rose/50 p-4 ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:bg-tint-rose max:ring-0">
                  <p className="break-words text-body font-semibold">{g.lessonTitle}</p>
                  <p className="mt-0.5 break-words text-small text-fg-muted">
                    {g.pageIndex + 1}-sahifa{g.pageTitle ? ` · ${g.pageTitle}` : ""}
                  </p>
                  <p className="mt-2 text-body">
                    <b className="text-h2 tabular-nums">{g.students}</b> o&apos;quvchi · {g.count} savol
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button asChild variant="secondary" size="sm" className="h-11 flex-1 px-3">
                      <Link href={`/teacher/lessons/${g.lessonId}/present`}>
                        <Icon name="present" size={16} />
                        Sinfda ko&apos;rsatish
                      </Link>
                    </Button>
                    <Button variant="secondary" size="sm" className="h-11 flex-1 px-3" onClick={() => setGroupReply(groupReply === key ? null : key)} aria-expanded={groupReply === key}>
                      <Icon name="send" size={16} />
                      Hammasiga javob
                    </Button>
                  </div>
                  {groupReply === key ? (
                    <div className="mt-3">
                      <ReplyBox
                        initial=""
                        ctx={groupCtx(g)}
                        busy={busy === key}
                        cta={`${g.count} ta savolga yuborish`}
                        onSend={(text) =>
                          act(key, `/staff/questions/group/${g.lessonId}/${encodeURIComponent(g.pageId)}/reply${filter.classId ? `?classId=${filter.classId}` : ""}`, { text }, "Javob hammaga yuborildi")
                        }
                      />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="mt-8" aria-labelledby="q-list">
        <h2 id="q-list" className="text-h2">
          {STATUSES.find((s) => s.value === status)?.label ?? "Savollar"} ({questions.length})
        </h2>
        {questions.length === 0 ? (
          <EmptyState
            className="mt-3"
            icon={status === "open" ? "check" : "questions"}
            title={status === "open" ? "Hammasiga javob berilgan" : "Bu yerda hozircha savol yo'q"}
            text={status === "open" ? "Yangi savol kelganda shu yerda va menyudagi nishonda ko'rasiz." : undefined}
          />
        ) : (
          <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
            <ul className="space-y-2">
              {questions.map((q) => {
                const on = current?.id === q.id;
                return (
                  <li key={q.id} data-testid="teacher-question">
                    <button
                      type="button"
                      aria-current={on ? "true" : undefined}
                      onClick={() => pick(q.id)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-card bg-surface p-3 text-left ring-1 ring-inset transition-colors max:rounded-none max:border-[3px] max:border-fg max:ring-0",
                        on ? "ring-2 ring-brand-500 lg:bg-brand-50 max:lg:bg-brand-300" : "ring-line/70 hover:bg-surface-2",
                      )}
                    >
                      <Avatar name={q.student.name} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="min-w-0 truncate text-small font-semibold">{q.student.name}</span>
                          <Badge tone={STATUS_TONE[q.status]} className="shrink-0">
                            {STATUS_LABEL[q.status]}
                          </Badge>
                        </span>
                        <span className="mt-0.5 block truncate text-small">
                          <b>{KIND_LABEL[q.kind]}</b>
                          {q.text ? `: ${q.text}` : ""}
                        </span>
                        <span className="mt-0.5 block truncate text-caption text-fg-muted">
                          {q.classroom.name} · {q.lessonTitle} · {q.pageIndex + 1}-sahifa · {fmt(q.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="sticky top-6 hidden lg:block">{current ? detail(current) : null}</div>
          </div>
        )}
      </section>

      {current ? (
        <Sheet open={sheet} onOpenChange={setSheet} title={current.student.name} description={`${current.classroom.name} · ${current.lessonTitle}`}>
          <div className="px-2 pb-4">{detail(current, true)}</div>
        </Sheet>
      ) : null}
    </StaffPage>
  );
}

function QuestionDetail({ q, bare, ctx, busy, onReply, onResolve }: { q: TeacherQuestion; bare?: boolean; ctx: Ctx; busy: boolean; onReply: (text: string) => void; onResolve: () => void }) {
  return (
    <Panel aria-label="Tanlangan savol" bare={bare}>
      <div className="flex items-start gap-3">
        <Avatar name={q.student.name} size={44} />
        <div className="min-w-0 flex-1">
          <p className="break-words text-body font-semibold">
            {q.student.name} <span className="font-normal text-fg-muted">@{q.student.username}</span>
          </p>
          <p className="mt-0.5 break-words text-small text-fg-muted">
            {q.classroom.name} · {fmt(q.createdAt)}
          </p>
        </div>
        <Badge tone={STATUS_TONE[q.status]}>{STATUS_LABEL[q.status]}</Badge>
      </div>

      <div className="mt-4 rounded-[14px] bg-surface-2 p-3 max:rounded-none max:border-2 max:border-fg max:bg-surface">
        <p className="text-caption font-semibold text-fg-muted">
          {q.lessonTitle} · {q.pageIndex + 1}-sahifa{q.pageTitle ? ` (${q.pageTitle})` : ""}
        </p>
        <p className="mt-1 break-words text-body">
          <b>{KIND_LABEL[q.kind]}</b>
          {q.text ? `: ${q.text}` : ""}
        </p>
      </div>

      {q.reply ? (
        <div className="mt-3 rounded-[14px] border-l-4 border-success bg-tint-mint/50 p-3 max:rounded-none max:border-2 max:border-l-8 max:border-fg max:bg-tint-mint">
          <p className="text-caption font-semibold text-fg-muted">
            Javobingiz · {fmt(q.reply.at)} · {q.reply.seen ? "o'quvchi ko'rdi" : "hali ko'rmadi"}
          </p>
          <p className="mt-1 whitespace-pre-line break-words text-body">{q.reply.text}</p>
        </div>
      ) : null}

      <div className="mt-4">
        <ReplyBox initial={q.reply?.text ?? ""} ctx={ctx} busy={busy} cta={q.reply ? "Javobni yangilash" : "Javob yuborish"} onSend={onReply} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4 max:border-t-2 max:border-fg">
        <Button asChild variant="ghost" size="sm" className="h-11 px-3">
          <Link href={`/teacher/lessons/${q.lessonId}/present`}>
            <Icon name="present" size={16} />
            Sinfda ko&apos;rsatish
          </Link>
        </Button>
        {q.status !== "RESOLVED" ? (
          <Button variant="ghost" size="sm" className="h-11 px-3" disabled={busy} onClick={onResolve}>
            <Icon name="check" size={16} />
            Yopish
          </Button>
        ) : null}
      </div>
    </Panel>
  );
}
