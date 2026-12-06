"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { Avatar, Badge, Button, EmptyState, Sheet, type BadgeTone } from "@/components/ui-v2";
import { fmtDayTime } from "@/features/profile/format";
import { ChipGroup, PageHeader, Panel, SelectField, StaffPage, TextAreaField } from "@/features/staff/ui";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { REPLY_TEMPLATES, type QuestionGroup, type QuestionStatus, type TeacherClassRow, type TeacherQuestion } from "./types";

type StatusFilter = "open" | "answered" | "resolved" | "all";
const STATUSES: StatusFilter[] = ["open", "answered", "resolved", "all"];
const STATUS_TONE: Record<QuestionStatus, BadgeTone> = { OPEN: "danger", ANSWERED: "success", RESOLVED: "neutral" };

// SSR va brauzerda bir xil natija (hydration mos kelishi uchun), Asia/Tashkent
const fmt = fmtDayTime;
type Ctx = { room: string; link: string };

/** Tayyor javob chiplari: sinf xonasi va onlayn guruh havolasi bo'lsa o'zi qo'yiladi. */
function Templates({ ctx, onPick }: { ctx: Ctx; onPick: (text: string) => void }) {
  const t = useTranslations("staff.questions");
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("templates")}>
      {REPLY_TEMPLATES.filter((x) => (x.needs === "link" ? !!ctx.link : true)).map((x) => (
        <button
          key={x.id}
          type="button"
          onClick={() => onPick(t(`tpl.${x.id}.text`, { room: ctx.room || t("roomFallback"), link: ctx.link }))}
          className="inline-flex min-h-11 items-center rounded-full bg-surface-2 px-3.5 text-small font-semibold hover:bg-line max:rounded-none max:border-2 max:border-fg max:bg-surface max:hover:bg-brand-100"
        >
          {t(`tpl.${x.id}.label`)}
        </button>
      ))}
    </div>
  );
}

function ReplyBox({ initial, ctx, onSend, busy, cta }: { initial: string; ctx: Ctx; onSend: (text: string) => void; busy: boolean; cta: string }) {
  const t = useTranslations("staff.questions");
  const [text, setText] = useState(initial);
  return (
    <div className="space-y-3">
      <Templates ctx={ctx} onPick={setText} />
      <TextAreaField label={t("replyText")} rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("replyPh")} />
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
  const t = useTranslations("staff.questions");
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

  const act = async (key: string, path: string, body: unknown = {}, done = t("sent")) => {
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
  const status = (STATUSES.includes(filter.status as StatusFilter) ? filter.status : "open") as StatusFilter;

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
      onReply={(text) => act(q.id, `/staff/questions/${q.id}/reply`, { text }, t("replied"))}
      onResolve={() => act(q.id, `/staff/questions/${q.id}/resolve`, {}, t("resolved"))}
    />
  );

  return (
    <StaffPage wide>
      <PageHeader title={t("title")} description={t("description")} />

      <section aria-label={t("filterAria")} className="flex flex-col gap-3 md:flex-row md:items-end">
        <SelectField compact label={t("klass")} className="md:w-72" value={filter.classId} onChange={(e) => go({ classId: e.target.value })}>
          <option value="">{t("allClasses")}</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.openQuestions ? ` (${c.openQuestions})` : ""}
            </option>
          ))}
        </SelectField>
        <ChipGroup label={t("statusLabel")} value={status} options={STATUSES.map((s) => ({ value: s, label: t(`filter.${s}`) }))} onChange={(v) => go({ status: v })} />
      </section>

      {groups.length > 0 ? (
        <section className="mt-8" aria-labelledby="hot-pages">
          <h2 id="hot-pages" className="text-h2">
            {t("hot")}
          </h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {groups.map((g) => {
              const key = `${g.lessonId}:${g.pageId}`;
              return (
                <li key={key} className="rounded-card bg-tint-rose/50 p-4 ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:bg-tint-rose max:ring-0">
                  <p className="break-words text-body font-semibold">{g.lessonTitle}</p>
                  <p className="mt-0.5 break-words text-small text-fg-muted">
                    {t("page", { n: g.pageIndex + 1 })}{g.pageTitle ? ` · ${g.pageTitle}` : ""}
                  </p>
                  <p className="mt-2 text-body">
                    {t.rich("groupStats", { b: (c) => <b className="text-h2 tabular-nums">{c}</b>, students: g.students, count: g.count })}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button asChild variant="secondary" size="sm" className="h-11 flex-1 px-3">
                      <Link href={`/teacher/lessons/${g.lessonId}/present`}>
                        <Icon name="present" size={16} />
                        {t("present")}
                      </Link>
                    </Button>
                    <Button variant="secondary" size="sm" className="h-11 flex-1 px-3" onClick={() => setGroupReply(groupReply === key ? null : key)} aria-expanded={groupReply === key}>
                      <Icon name="send" size={16} />
                      {t("replyAll")}
                    </Button>
                  </div>
                  {groupReply === key ? (
                    <div className="mt-3">
                      <ReplyBox
                        initial=""
                        ctx={groupCtx(g)}
                        busy={busy === key}
                        cta={t("sendToN", { n: g.count })}
                        onSend={(text) =>
                          act(key, `/staff/questions/group/${g.lessonId}/${encodeURIComponent(g.pageId)}/reply${filter.classId ? `?classId=${filter.classId}` : ""}`, { text }, t("repliedAll"))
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
          {t(`filter.${status}`)} ({questions.length})
        </h2>
        {questions.length === 0 ? (
          <EmptyState
            className="mt-3"
            icon={status === "open" ? "check" : "questions"}
            title={status === "open" ? t("allAnswered") : t("noneHere")}
            text={status === "open" ? t("allAnsweredText") : undefined}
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
                            {t(`status.${q.status}`)}
                          </Badge>
                        </span>
                        <span className="mt-0.5 block truncate text-small">
                          <b>{t(`kind.${q.kind}`)}</b>
                          {q.text ? `: ${q.text}` : ""}
                        </span>
                        <span className="mt-0.5 block truncate text-caption text-fg-muted">
                          {q.classroom.name} · {q.lessonTitle} · {t("page", { n: q.pageIndex + 1 })} · {fmt(q.createdAt)}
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
  const t = useTranslations("staff.questions");
  return (
    <Panel aria-label={t("selected")} bare={bare}>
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
        <Badge tone={STATUS_TONE[q.status]}>{t(`status.${q.status}`)}</Badge>
      </div>

      <div className="mt-4 rounded-[14px] bg-surface-2 p-3 max:rounded-none max:border-2 max:border-fg max:bg-surface">
        <p className="text-caption font-semibold text-fg-muted">
          {q.lessonTitle} · {t("page", { n: q.pageIndex + 1 })}{q.pageTitle ? ` (${q.pageTitle})` : ""}
        </p>
        <p className="mt-1 break-words text-body">
          <b>{t(`kind.${q.kind}`)}</b>
          {q.text ? `: ${q.text}` : ""}
        </p>
      </div>

      {q.reply ? (
        <div className="mt-3 rounded-[14px] border-l-4 border-success bg-tint-mint/50 p-3 max:rounded-none max:border-2 max:border-l-8 max:border-fg max:bg-tint-mint">
          <p className="text-caption font-semibold text-fg-muted">
            {t("yourReply", { time: fmt(q.reply.at), seen: q.reply.seen ? t("seen") : t("notSeen") })}
          </p>
          <p className="mt-1 whitespace-pre-line break-words text-body">{q.reply.text}</p>
        </div>
      ) : null}

      <div className="mt-4">
        <ReplyBox initial={q.reply?.text ?? ""} ctx={ctx} busy={busy} cta={q.reply ? t("update") : t("send")} onSend={onReply} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4 max:border-t-2 max:border-fg">
        <Button asChild variant="ghost" size="sm" className="h-11 px-3">
          <Link href={`/teacher/lessons/${q.lessonId}/present`}>
            <Icon name="present" size={16} />
            {t("present")}
          </Link>
        </Button>
        {q.status !== "RESOLVED" ? (
          <Button variant="ghost" size="sm" className="h-11 px-3" disabled={busy} onClick={onResolve}>
            <Icon name="check" size={16} />
            {t("close")}
          </Button>
        ) : null}
      </div>
    </Panel>
  );
}
