import Link from "next/link";
import { ROUTES } from "@/config/routes";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";
import { JoinClassForm } from "./JoinClassForm";
import { LeaveClassButton } from "./LeaveClassButton";
import type { StudentClass } from "./types";

const S = ROUTES.student;

/** Tashqi havola faqat https bo'lsa (server ham tekshiradi). */
export function SafeExternalLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  if (!/^https:\/\//i.test(href)) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={className}>
      {children}
    </a>
  );
}

export function ClassLessonList({ c }: { c: StudentClass }) {
  if (c.lessons.length === 0) {
    return <p className="mt-3 border-[3px] border-dashed border-ink bg-paper p-3 text-sm">Ustoz hali dars biriktirmagan. Tez orada shu yerda paydo bo&apos;ladi.</p>;
  }
  const next = c.lessons.find((l) => !l.completed);
  return (
    <ol className="mt-3 grid gap-2 md:grid-cols-2">
      {c.lessons.map((l, i) => (
        <li key={l.id}>
          <Link
            href={`${S}/lesson/${l.id}?from=class`}
            className={`flex items-center gap-3 border-[3px] border-ink px-3 py-2.5 hover:-translate-y-0.5 ${l.id === next?.id ? "bg-acid" : l.completed ? "bg-sky/60" : "bg-paper"}`}
          >
            <span className="grid size-7 shrink-0 place-items-center border-2 border-ink/60 font-mono text-xs font-bold">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block break-words font-semibold leading-tight">{l.title}</span>
              <span className="label mt-1 block text-[11px]">{l.completed ? "Tugatildi ✓" : l.id === next?.id ? `Keyingi · ${l.pages} sahifa` : `${l.pages} sahifa`}</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** O'quvchi: "Ustoz sinflari" — kod bilan qo'shilish, ustoz biriktirgan darslar, onlayn guruh, savollar. */
export async function StudentClassesPage() {
  await requireRole("STUDENT");
  const { classes } = await apiGet<{ classes: StudentClass[] }>("/learning/classes");
  const unread = classes.reduce((n, c) => n + c.unreadReplies, 0);
  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-8 sm:py-10">
      <p className="label">O&apos;qish</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-[clamp(32px,5vw,60px)]">
          Ustoz sinflari<span className="text-tomato">.</span>
        </h1>
        <Link href={`${S}/questions`} className="inline-flex min-h-11 items-center gap-2 border-[3px] border-ink bg-white px-3 py-2 font-bold hover:bg-acid">
          Savollarim
          {unread ? <span className="border-2 border-ink bg-tomato px-1.5 text-xs font-black">{unread} yangi</span> : null}
        </Link>
      </div>

      <div className="mt-6 max-w-xl">
        <JoinClassForm />
      </div>

      {classes.length === 0 ? (
        <p className="mt-8 border-[3px] border-dashed border-ink bg-white p-6 text-lg">
          Hali hech qaysi sinfga qo&apos;shilmagansiz. Ustozingizdan sinf kodini so&apos;rang.
        </p>
      ) : (
        <div className="mt-8 space-y-6">
          {classes.map((c) => (
            <section key={c.id} className="border-[3px] border-ink bg-white p-4 shadow-[6px_6px_0_0_var(--color-ink)] sm:p-6" aria-labelledby={`cls-${c.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id={`cls-${c.id}`} className="display-cond break-words text-2xl sm:text-3xl">
                    {c.name}
                  </h2>
                  <p className="mt-1 break-words">
                    Ustoz: <b>{c.teacherName}</b>
                    {c.room ? <> · {c.room}</> : null}
                  </p>
                  <p className="label mt-1">
                    {c.completedLessons} / {c.lessons.length} dars tugatildi
                    {c.archived ? " · sinf arxivlangan" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {c.helpLink ? (
                    <SafeExternalLink href={c.helpLink} className="inline-flex min-h-10 items-center border-[3px] border-ink bg-sky px-3 py-1.5 text-sm font-bold hover:bg-acid">
                      Onlayn guruh ↗
                    </SafeExternalLink>
                  ) : null}
                  <LeaveClassButton classId={c.id} name={c.name} />
                </div>
              </div>
              <ClassLessonList c={c} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
