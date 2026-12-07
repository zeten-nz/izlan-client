import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Button } from "@/components/ui-v2";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { cn } from "@/lib/cn";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.admin.home");
  return { title: t("metaTitle"), robots: { index: false } };
}

type AdminStats = {
  students: number;
  newStudentsThisWeek: number;
  activeThisWeek: number;
  teachers: number;
  month: { month: string; creditedCount: number; creditedSum: number };
  pendingTopups: number;
  reviewIncomes: number;
  grammarInReview: number;
  openQuestions: number;
};

const num = (n: number) => n.toLocaleString("ru-RU").replace(/ /g, " ");

/**
 * Admin bosh sahifasi (docs/ustoz-admin U5.1, Q3 = A): avval kutayotgan ishlar (kirimlar, to'lovlar, grammatika),
 * so'ng asosiy raqamlar va bo'limlar. Ma'lumot — `GET /admin/stats` (faqat count/sum).
 */
async function AdminHome() {
  const user = await requireRole("ADMIN");
  const [s, t] = await Promise.all([apiGet<AdminStats>("/admin/stats"), getTranslations("staff.admin.home")]);
  const m = Number(s.month.month.slice(5, 7));
  const monthName = m >= 1 && m <= 12 ? t(`months.${m}` as "months.1") : s.month.month;
  const todo = [
    s.reviewIncomes > 0 && { key: "review", tone: "rose", icon: "wallet", title: t("todo.reviewTitle", { n: s.reviewIncomes }), text: t("todo.reviewText"), href: "/admin/incomes?tab=review", cta: t("todo.reviewCta") },
    s.pendingTopups > 0 && { key: "pending", tone: "sun", icon: "timer", title: t("todo.pendingTitle", { n: s.pendingTopups }), text: t("todo.pendingText"), href: "/admin/incomes", cta: t("todo.pendingCta") },
    s.grammarInReview > 0 && { key: "grammar", tone: "sky", icon: "grammar", title: t("todo.grammarTitle", { n: s.grammarInReview }), text: t("todo.grammarText"), href: "/admin/grammar", cta: t("todo.grammarCta") },
  ].filter(Boolean) as { key: string; tone: "rose" | "sun" | "sky"; icon: IconName; title: string; text: string; href: string; cta: string }[];

  return (
    <StaffPage>
      <PageHeader
        title={t("hello", { name: user.firstName })}
        description={t("description")}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/admin/teachers?add=1">
                <Icon name="teacher" size={20} />
                {t("addTeacher")}
              </Link>
            </Button>
            <Button asChild>
              <Link href="/admin/incomes">
                <Icon name="plus" size={20} />
                {t("addIncome")}
              </Link>
            </Button>
          </>
        }
      />

      <div className="space-y-8">
        {/* 1. Kutayotgan ishlar */}
        <section aria-labelledby="todo">
          <h2 id="todo" className="sr-only">
            {t("todoTitle")}
          </h2>
          {todo.length ? (
            <div className={cn("grid gap-3", todo.length > 1 && "md:grid-cols-2", todo.length > 2 && "lg:grid-cols-3")} data-testid="admin-todo">
              {todo.map((w) => (
                <div key={w.key} className={cn("flex flex-col justify-between gap-4 rounded-card p-5 max:border-[3px] max:border-fg max:shadow-card", TINT[w.tone].bg)}>
                  <div>
                    <p className={cn("flex items-center gap-2 text-small font-semibold", TINT[w.tone].ink)}>
                      <Icon name={w.icon} size={18} />
                      {t("waiting")}
                    </p>
                    <p className="mt-1 text-display tabular-nums">{w.title}</p>
                    <p className="mt-1 text-small">{w.text}</p>
                  </div>
                  <Button asChild variant={w.key === "review" ? "primary" : "secondary"} className="self-start">
                    <Link href={w.href}>
                      {w.cta}
                      <Icon name="arrow-right" size={20} />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-4 rounded-card bg-tint-mint p-5 max:border-[3px] max:border-fg max:shadow-card" data-testid="admin-todo">
              <span className="inline-grid size-12 shrink-0 place-items-center rounded-full bg-surface text-success max:rounded-none max:border-2 max:border-fg">
                <Icon name="check" size={24} />
              </span>
              <div>
                <p className="text-h2 text-ink-mint">{t("noTodo")}</p>
                <p className="mt-0.5 text-small">{t("noTodoText")}</p>
              </div>
            </div>
          )}
        </section>

        {/* 2. Raqamlar */}
        <section aria-labelledby="numbers">
          <h2 id="numbers" className="mb-3 text-h2">
            {t("numbers")}
          </h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="admin-stats">
            <Stat icon="profile" label={t("stats.students")} value={num(s.students)} hint={s.newStudentsThisWeek ? t("stats.newThisWeek", { n: num(s.newStudentsThisWeek) }) : t("stats.noNewThisWeek")} details={t("stats.details", { label: t("stats.students") })} />
            <Stat icon="streak" label={t("stats.active")} value={num(s.activeThisWeek)} hint={s.students ? t("stats.activeShare", { p: Math.round((s.activeThisWeek / s.students) * 100) }) : "—"} details="" />
            <Stat icon="wallet" label={t("stats.income", { month: monthName })} value={t("stats.sum", { sum: num(s.month.creditedSum) })} hint={t("stats.payments", { n: num(s.month.creditedCount) })} href="/admin/incomes?tab=report" details={t("stats.details", { label: t("stats.income", { month: monthName }) })} />
            <Stat icon="teacher" label={t("stats.teachers")} value={num(s.teachers)} hint={s.openQuestions ? t("stats.openQuestions", { n: num(s.openQuestions) }) : t("stats.noOpenQuestions")} href="/admin/teachers" details={t("stats.details", { label: t("stats.teachers") })} />
          </ul>
        </section>

        {/* 3. Bo'limlar */}
        <section aria-labelledby="sections">
          <h2 id="sections" className="mb-3 text-h2">
            {t("sections")}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Section href="/admin/incomes" icon="wallet" title={t("sec.incomes")} text={t("sec.incomesText")} />
            <Section href="/admin/teachers" icon="teacher" title={t("sec.teachers")} text={t("sec.teachersText")} />
            <Section href="/admin/catalog" icon="tree" title={t("sec.catalog")} text={t("sec.catalogText")} />
            <Section href="/admin/cosmetics" icon="palette" title={t("sec.cosmetics")} text={t("sec.cosmeticsText")} />
            <Section href="/admin/achievements" icon="medal" title={t("sec.achievements")} text={t("sec.achievementsText")} />
            <Section href="/admin/grammar" icon="grammar" title={t("sec.grammar")} text={t("sec.grammarText")} />
          </div>
        </section>
      </div>
    </StaffPage>
  );
}

const TINT = {
  rose: { bg: "bg-tint-rose", ink: "text-ink-rose" },
  sun: { bg: "bg-tint-sun", ink: "text-ink-sun" },
  sky: { bg: "bg-tint-sky", ink: "text-ink-sky" },
} as const;

function Stat({ icon, label, value, hint, href, details }: { icon: IconName; label: string; value: string; hint: string; href?: string; details: string }) {
  const body = (
    <>
      <p className="flex items-center gap-2 text-small font-semibold text-fg-muted max:text-fg">
        <Icon name={icon} size={18} />
        {label}
      </p>
      <p className="mt-1.5 break-words text-h1 font-bold tabular-nums">{value}</p>
      <p className="mt-0.5 text-small text-fg-muted">{hint}</p>
    </>
  );
  const cls =
    "block rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 sm:p-5 max:border-[3px] max:border-fg max:ring-0";
  return href ? (
    <li className={cn(cls, "relative transition-shadow hover:shadow-raised")}>
      {body}
      <Link href={href} className="absolute inset-0 rounded-card max:rounded-none" aria-label={details} />
    </li>
  ) : (
    <li className={cls}>{body}</li>
  );
}

function Section({ href, icon, title, text }: { href: string; icon: IconName; title: string; text: string }) {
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

export default function AdminPage() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <AdminHome />
    </Suspense>
  );
}
