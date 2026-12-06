import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Button } from "@/components/ui-v2";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { cn } from "@/lib/cn";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Admin paneli", robots: { index: false } };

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
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const monthName = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1] ?? ym;

/**
 * Admin bosh sahifasi (docs/ustoz-admin U5.1, Q3 = A): avval kutayotgan ishlar (kirimlar, to'lovlar, grammatika),
 * so'ng asosiy raqamlar va bo'limlar. Ma'lumot — `GET /admin/stats` (faqat count/sum).
 */
async function AdminHome() {
  const user = await requireRole("ADMIN");
  const s = await apiGet<AdminStats>("/admin/stats");
  const todo = [
    s.reviewIncomes > 0 && { key: "review", tone: "rose", icon: "wallet", title: `${s.reviewIncomes} ta kirim`, text: "Ko'rib chiqish kerak: kimga tegishli ekanini aniqlang.", href: "/admin/incomes?tab=review", cta: "Ko'rib chiqish" },
    s.pendingTopups > 0 && { key: "pending", tone: "sun", icon: "timer", title: `${s.pendingTopups} ta to'lov`, text: "O'quvchilar to'lov qilishni kutmoqda (kartaga tushishi kerak).", href: "/admin/incomes", cta: "Kutayotganlar" },
    s.grammarInReview > 0 && { key: "grammar", tone: "sky", icon: "grammar", title: `${s.grammarInReview} ta qoida`, text: "Grammatika: tekshiruvda, tasdiq kutmoqda.", href: "/admin/grammar", cta: "Tekshirish" },
  ].filter(Boolean) as { key: string; tone: "rose" | "sun" | "sky"; icon: IconName; title: string; text: string; href: string; cta: string }[];

  return (
    <StaffPage>
      <PageHeader
        title={`Salom, ${user.firstName}!`}
        description="Bugungi holat va kutayotgan ishlar."
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/admin/teachers?add=1">
                <Icon name="teacher" size={20} />
                Ustoz qo&apos;shish
              </Link>
            </Button>
            <Button asChild>
              <Link href="/admin/incomes">
                <Icon name="plus" size={20} />
                Kirim kiritish
              </Link>
            </Button>
          </>
        }
      />

      <div className="space-y-8">
        {/* 1. Kutayotgan ishlar */}
        <section aria-labelledby="todo">
          <h2 id="todo" className="sr-only">
            Kutayotgan ishlar
          </h2>
          {todo.length ? (
            <div className={cn("grid gap-3", todo.length > 1 && "md:grid-cols-2", todo.length > 2 && "lg:grid-cols-3")} data-testid="admin-todo">
              {todo.map((t) => (
                <div key={t.key} className={cn("flex flex-col justify-between gap-4 rounded-card p-5 max:border-[3px] max:border-fg max:shadow-card", TINT[t.tone].bg)}>
                  <div>
                    <p className={cn("flex items-center gap-2 text-small font-semibold", TINT[t.tone].ink)}>
                      <Icon name={t.icon} size={18} />
                      Kutmoqda
                    </p>
                    <p className="mt-1 text-display tabular-nums">{t.title}</p>
                    <p className="mt-1 text-small">{t.text}</p>
                  </div>
                  <Button asChild variant={t.key === "review" ? "primary" : "secondary"} className="self-start">
                    <Link href={t.href}>
                      {t.cta}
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
                <p className="text-h2 text-ink-mint">Kutayotgan ish yo&apos;q</p>
                <p className="mt-0.5 text-small">Kirimlar hal qilingan, grammatika navbati bo&apos;sh.</p>
              </div>
            </div>
          )}
        </section>

        {/* 2. Raqamlar */}
        <section aria-labelledby="numbers">
          <h2 id="numbers" className="mb-3 text-h2">
            Raqamlar
          </h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="admin-stats">
            <Stat icon="profile" label="O'quvchilar" value={num(s.students)} hint={s.newStudentsThisWeek ? `+${num(s.newStudentsThisWeek)} shu hafta` : "Shu hafta yangi yo'q"} />
            <Stat icon="streak" label="Shu hafta o'rgangan" value={num(s.activeThisWeek)} hint={s.students ? `${Math.round((s.activeThisWeek / s.students) * 100)}% o'quvchilar` : "—"} />
            <Stat icon="wallet" label={`Kirim · ${monthName(s.month.month)}`} value={`${num(s.month.creditedSum)} so'm`} hint={`${num(s.month.creditedCount)} ta to'lov`} href="/admin/incomes?tab=report" />
            <Stat icon="teacher" label="Ustozlar" value={num(s.teachers)} hint={s.openQuestions ? `${num(s.openQuestions)} ta javobsiz savol` : "Javobsiz savol yo'q"} href="/admin/teachers" />
          </ul>
        </section>

        {/* 3. Bo'limlar */}
        <section aria-labelledby="sections">
          <h2 id="sections" className="mb-3 text-h2">
            Bo&apos;limlar
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Section href="/admin/incomes" icon="wallet" title="Kirimlar" text="Kiritish, ko'rib chiqish, oylik hisobot" />
            <Section href="/admin/teachers" icon="teacher" title="Ustozlar" text="Ro'yxat va yangi ustoz qo'shish" />
            <Section href="/admin/catalog" icon="tree" title="Ta'lim tuzilmasi" text="Yo'nalishlar, darajalar, mavzular" />
            <Section href="/admin/cosmetics" icon="palette" title="Bezaklar" text="XP do'koni katalogi" />
            <Section href="/admin/achievements" icon="medal" title="Yutuqlar" text="Nishonlar va shartlar" />
            <Section href="/admin/grammar" icon="grammar" title="Grammatika boshqaruvi" text="Qoidalar, tekshiruv, relizlar" />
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

function Stat({ icon, label, value, hint, href }: { icon: IconName; label: string; value: string; hint: string; href?: string }) {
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
      <Link href={href} className="absolute inset-0 rounded-card max:rounded-none" aria-label={`${label}: batafsil`} />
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
