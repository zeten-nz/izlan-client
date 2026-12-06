import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Spot } from "@/components/illustrations/Spot";
import { Badge, Button } from "@/components/ui-v2";
import { CopyCode } from "@/features/classroom/CopyCode";
import type { TeacherClassRow, TeacherQuestion } from "@/features/classroom/types";
import type { LessonRow } from "@/features/lessons/TeacherLessons";
import { fmtDayTime } from "@/features/profile/format";
import { PageHeader, Panel, StaffLoading, StaffPage } from "@/features/staff/ui";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.teacher");
  return { title: t("home.metaTitle"), robots: { index: false } };
}

const presentHref = (l: LessonRow) => `/teacher/lessons/${l.id}/present${l.published ? "" : "?source=draft"}`;

/**
 * Ustoz bosh sahifasi — "Bugun" (docs/ustoz-admin U2): avval diqqat talab qiladigan ishlar (javobsiz savollar,
 * qoralamalar), so'ng sinflar va oxirgi darslar. Yangi ustozga — 3 qadamli boshlash. Ma'lumot mavjud endpoint'lardan.
 */
async function TeacherHome() {
  const user = await requireRole("TEACHER");
  const t = await getTranslations("staff.teacher.home");
  const tq = await getTranslations("staff.questions");
  const [{ questions }, { classes }, { lessons }] = await Promise.all([
    apiGet<{ questions: TeacherQuestion[] }>("/staff/questions?status=open"),
    apiGet<{ classes: TeacherClassRow[] }>("/staff/classes"),
    apiGet<{ lessons: LessonRow[] }>("/staff/lessons"),
  ]);
  const active = classes.filter((c) => !c.archived);
  const drafts = lessons.filter((l) => !l.published);
  const recent = lessons.slice(0, 5); // server: updatedAt bo'yicha kamayish
  const oldest = [...questions].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  const isNew = active.length === 0 && lessons.length === 0;

  return (
    <StaffPage>
      <PageHeader
        title={t("hello", { name: user.firstName })}
        description={isNew ? t("descNew") : t("desc")}
        actions={
          isNew ? undefined : (
            <>
              <Button asChild variant="secondary">
                <Link href="/teacher/classes?new=1">
                  <Icon name="classes" size={20} />
                  {t("createClass")}
                </Link>
              </Button>
              <Button asChild>
                <Link href="/teacher/lessons?new=1">
                  <Icon name="plus" size={20} />
                  {t("newLesson")}
                </Link>
              </Button>
            </>
          )
        }
      />

      {isNew ? (
        <Onboarding t={t} />
      ) : (
        <div className="space-y-6">
          {/* 1. Diqqat talab qiladi */}
          <section aria-labelledby="today" className="grid gap-3 md:grid-cols-2">
            <h2 id="today" className="sr-only">
              {t("today")}
            </h2>
            {questions.length > 0 ? (
              <div className="flex flex-col justify-between gap-4 rounded-card bg-tint-rose p-5 max:border-[3px] max:border-fg max:shadow-card" data-testid="home-questions">
                <div>
                  <p className="flex items-center gap-2 text-small font-semibold text-ink-rose">
                    <Icon name="questions" size={18} />
                    {t("waiting")}
                  </p>
                  <p className="mt-1 text-display tabular-nums">{t("questionsN", { n: questions.length })}</p>
                  {oldest ? (
                    <p className="mt-1 text-small">
                      {t.rich("oldest", { b: (c) => <b>{c}</b>, name: oldest.student.name, kind: tq(`kind.${oldest.kind}`).toLowerCase(), klass: oldest.classroom.name, lesson: oldest.lessonTitle, time: fmtDayTime(oldest.createdAt) })}
                    </p>
                  ) : null}
                </div>
                <Button asChild className="self-start">
                  <Link href="/teacher/questions">
                    {t("answer")}
                    <Icon name="arrow-right" size={20} />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-4 rounded-card bg-tint-mint p-5 max:border-[3px] max:border-fg max:shadow-card" data-testid="home-questions">
                <span className="inline-grid size-12 shrink-0 place-items-center rounded-full bg-surface text-success max:rounded-none max:border-2 max:border-fg">
                  <Icon name="check" size={24} />
                </span>
                <div>
                  <p className="text-h2 text-ink-mint">{t("allAnswered")}</p>
                  <p className="mt-0.5 text-small">{t("allAnsweredText")}</p>
                </div>
              </div>
            )}

            {drafts.length > 0 ? (
              <div className="flex flex-col justify-between gap-4 rounded-card bg-tint-sun p-5 max:border-[3px] max:border-fg max:shadow-card">
                <div>
                  <p className="flex items-center gap-2 text-small font-semibold text-ink-sun">
                    <Icon name="edit" size={18} />
                    {t("unfinished")}
                  </p>
                  <p className="mt-1 text-display tabular-nums">{t("draftsN", { n: drafts.length })}</p>
                  <p className="mt-1 truncate text-small">
                    {t.rich("lastDraft", { b: (c) => <b>{c}</b>, title: drafts[0].title, level: drafts[0].topic.levelCode, topic: drafts[0].topic.title })}
                  </p>
                </div>
                <Button asChild variant="secondary" className="self-start">
                  <Link href={`/teacher/lessons/${drafts[0].id}`}>
                    {t("continue")}
                    <Icon name="arrow-right" size={20} />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-4 rounded-card bg-tint-sky p-5 max:border-[3px] max:border-fg max:shadow-card">
                <span className="inline-grid size-12 shrink-0 place-items-center rounded-full bg-surface text-ink-sky max:rounded-none max:border-2 max:border-fg">
                  <Icon name="library" size={24} />
                </span>
                <div className="min-w-0">
                  <p className="text-h2 text-ink-sky">{t("noDrafts")}</p>
                  <p className="mt-0.5 text-small">
                    {t("needTopic")}{" "}
                    <Link href="/teacher/library" className="font-semibold underline">
                      {t("copyFromLibrary")}
                    </Link>
                    .
                  </p>
                </div>
              </div>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            {/* 2. Sinflarim */}
            <Panel
              title={t("myClasses")}
              action={
                <Link href="/teacher/classes" className="inline-flex min-h-11 items-center gap-1 text-small font-semibold text-accent hover:underline max:text-fg">
                  {t("all")}
                  <Icon name="chevron-right" size={16} />
                </Link>
              }
            >
              {active.length === 0 ? (
                <p className="text-small text-fg-muted">
                  {t("noClasses")}{" "}
                  <Link href="/teacher/classes?new=1" className="font-semibold text-accent underline">
                    {t("createClassLink")}
                  </Link>{" "}
                  {t("giveCode")}
                </p>
              ) : (
                <ul className="-mx-1 divide-y divide-line max:divide-y-2 max:divide-fg">
                  {active.slice(0, 6).map((c) => (
                    <li key={c.id} className="flex items-center gap-3 px-1 py-2.5">
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-body font-semibold">
                          <Link href={`/teacher/classes/${c.id}`} className="hover:underline">
                            {c.name}
                          </Link>
                        </h3>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-fg-muted">
                          <span>{t("students", { n: c.members })}</span>
                          <span>{t("lessons", { n: c.lessons })}</span>
                          {c.openQuestions ? <Badge tone="danger">{t("unanswered", { n: c.openQuestions })}</Badge> : null}
                        </p>
                      </div>
                      <CopyCode code={c.joinCode} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            {/* 3. Oxirgi darslar */}
            <Panel
              title={t("recent")}
              action={
                <Link href="/teacher/lessons" className="inline-flex min-h-11 items-center gap-1 text-small font-semibold text-accent hover:underline max:text-fg">
                  {t("all")}
                  <Icon name="chevron-right" size={16} />
                </Link>
              }
            >
              {recent.length === 0 ? (
                <p className="text-small text-fg-muted">
                  {t("noLessons")}{" "}
                  <Link href="/teacher/lessons?new=1" className="font-semibold text-accent underline">
                    {t("firstLesson")}
                  </Link>
                  .
                </p>
              ) : (
                <ul className="-mx-1 divide-y divide-line max:divide-y-2 max:divide-fg">
                  {recent.map((l) => (
                    <li key={l.id} className="flex items-center gap-2 px-1 py-2.5">
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-body font-semibold">
                          <Link href={`/teacher/lessons/${l.id}`} className="hover:underline">
                            {l.title}
                          </Link>
                        </h3>
                        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-small text-fg-muted">
                          <span className="truncate">
                            {l.topic.levelCode} · {l.topic.title}
                          </span>
                          {!l.published ? <Badge>{t("draft")}</Badge> : null}
                        </p>
                      </div>
                      <Link
                        href={presentHref(l)}
                        aria-label={t("presentAria", { title: l.title })}
                        className="inline-grid size-11 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg max:rounded-none max:border-2 max:border-fg max:text-fg"
                      >
                        <Icon name="present" size={20} />
                      </Link>
                      <Link
                        href={`/teacher/lessons/${l.id}`}
                        aria-label={t("editAria", { title: l.title })}
                        className="inline-grid size-11 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg max:rounded-none max:border-2 max:border-fg max:text-fg"
                      >
                        <Icon name="edit" size={20} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          {/* 4. Tezkor amallar */}
          <section aria-labelledby="quick" className="pt-2">
            <h2 id="quick" className="mb-3 text-h2">
              {t("quick")}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <Quick href="/teacher/library" icon="library" title={t("qLibrary")} text={t("qLibraryText")} />
              <Quick href="/teacher/grammar" icon="grammar" title={t("qGrammar")} text={t("qGrammarText")} />
              <Quick href="/teacher/questions?status=all" icon="questions" title={t("qQuestions")} text={t("qQuestionsText")} />
            </div>
          </section>
        </div>
      )}
    </StaffPage>
  );
}

function Quick({ href, icon, title, text }: { href: string; icon: IconName; title: string; text: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-16 items-center gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 transition-shadow hover:shadow-raised max:border-[3px] max:border-fg max:ring-0 max:hover:-translate-x-0.5 max:hover:-translate-y-0.5"
    >
      <span className="inline-grid size-10 shrink-0 place-items-center rounded-[12px] bg-surface-2 max:rounded-none max:border-2 max:border-fg max:bg-brand-300">
        <Icon name={icon} size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold">{title}</span>
        <span className="block truncate text-small text-fg-muted">{text}</span>
      </span>
      <Icon name="chevron-right" size={18} className="text-fg-subtle max:text-fg" />
    </Link>
  );
}

const STEPS: { n: 1 | 2 | 3; href: string; icon: IconName }[] = [
  { n: 1, href: "/teacher/classes?new=1", icon: "classes" },
  { n: 2, href: "/teacher/library", icon: "library" },
  { n: 3, href: "/teacher/classes", icon: "send" },
];

function Onboarding({ t }: { t: (key: `s${1 | 2 | 3}${"" | "Text" | "Cta"}`) => string }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px] lg:items-center">
      <ol className="space-y-3">
        {STEPS.map((s) => (
          <li key={s.n} className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 sm:flex-row sm:items-center sm:p-5 max:border-[3px] max:border-fg max:ring-0">
            <span className="inline-grid size-11 shrink-0 place-items-center rounded-full bg-brand-300 text-h2 font-bold text-fg-on-brand max:rounded-none max:border-2 max:border-fg">{s.n}</span>
            <div className="min-w-0 flex-1">
              <h2 className="text-h2">{t(`s${s.n}`)}</h2>
              <p className="mt-0.5 text-small text-fg-muted">{t(`s${s.n}Text`)}</p>
            </div>
            <Button asChild variant={s.n === 1 ? "primary" : "secondary"} className="shrink-0">
              <Link href={s.href}>
                <Icon name={s.icon} size={20} />
                {t(`s${s.n}Cta`)}
              </Link>
            </Button>
          </li>
        ))}
      </ol>
      <Spot name="teachers" size={240} className="mx-auto hidden lg:block" />
    </div>
  );
}

export default function TeacherPage() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <TeacherHome />
    </Suspense>
  );
}
