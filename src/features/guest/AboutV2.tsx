import { cacheLife } from "next/cache";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Spot } from "@/components/illustrations/Spot";
import { Card } from "@/components/ui-v2";
import { Marquee } from "@/components/ui/Marquee";
import { ROUTES, SECTIONS } from "@/config/routes";
import { FAQ, FEATURES, STEPS } from "@/features/landing/content/copy";
import { GUEST_ROUTES as G } from "@/features/student/shell-v2/nav";
import { formatUzs } from "@/lib/money";
import { getTranslations } from "next-intl/server";

/**
 * /haqida — landing o'rnidagi qisqa, yengil sahifa (Qism 7.4): nima, qanday ishlaydi, narx, ustozlar uchun, FAQ, hujjatlar.
 * Eski brutalist bezaklar (qiyshiq kollaj, Tilt, Sticker) yo'q; Marquee — faqat Maksimalizmda (M6.2) — faqat matn va tokenlar, JS deyarli yo'q (3G).
 * Matnlar landing kontentidan (features/landing/content/copy.ts) — bitta manba.
 */

type PublicCourse = { id: string; slug: string; title: string; description: string; monthlyPriceUzs: number | null; levels: string[]; accessDays: number };
const API_URL = process.env.API_URL ?? "http://127.0.0.1:4000";

async function loadCourses(): Promise<PublicCourse[] | null> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${API_URL}/api/public/prices`);
    return res.ok ? ((await res.json()) as PublicCourse[]) : null;
  } catch {
    return null;
  }
}

const FEATURE_ICON: Record<string, IconName> = {
  placement: "test",
  roadmap: "learn",
  formats: "practice",
  mistakes: "notebook",
  daily: "goal",
  honest: "check",
};

function H2({ id, children }: { id?: string; children: string }) {
  return (
    <h2 id={id} className="scroll-mt-20 text-h1">
      {children}
    </h2>
  );
}

export async function AboutV2() {
  const courses = await loadCourses();
  const t = await getTranslations("about");
  return (
    <div className="mx-auto max-w-[720px] space-y-10 px-4 py-6 sm:px-6 lg:py-10" data-testid="about-v2">
      <section>
        <p className="text-small font-semibold text-brand-700">{t("eyebrow")}</p>
        <h1 className="mt-1 text-display">{t("title")}</h1>
        <p className="mt-3 text-body text-fg-muted">{t("faq.f1.a")}</p>
        <div className="mt-5 grid gap-2 sm:flex">
          <Link href={G.test} className="inline-flex h-12 items-center justify-center gap-2 rounded-btn bg-fg px-5 text-body font-semibold text-fg-inverse">
            {t("startTest")}
            <Icon name="arrow-right" size={20} />
          </Link>
          <Link href={ROUTES.register} className="inline-flex h-12 items-center justify-center rounded-btn bg-surface px-5 text-body font-semibold ring-1 ring-inset ring-line">
            {t("register")}
          </Link>
        </div>
      </section>
      {/* Maksimalizm (M6.2): eski landing lentasi qaytdi — faqat shu sahifada, Standart'da ko'rinmaydi, reduced-motion'da to'xtaydi */}
      <div aria-hidden className="-mx-4 hidden overflow-hidden border-y-[3px] border-fg bg-brand-300 py-3 sm:-mx-6 max:block motion-reduce:[&_*]:animate-none">
        <Marquee items={FEATURES.map((f) => t(`feat.${f.id}.title`))} className="font-max-display text-xl font-black uppercase italic" />
      </div>

      <section aria-labelledby="h-how">
        <H2 id={SECTIONS.how}>{t("how")}</H2>
        <ol className="mt-4 space-y-3">
          {STEPS.map((s) => (
            <li key={s.id} className="flex gap-4 rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-300 text-small font-bold">{s.n}</span>
              <span>
                <span className="block text-h3">{t(`steps.${s.id}.title`)}</span>
                <span className="mt-0.5 block text-small text-fg-muted">{t(`steps.${s.id}.text`)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <H2 id={SECTIONS.features}>{t("features")}</H2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.id} className="rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70">
              <span className="grid size-9 place-items-center rounded-chip bg-tint-sky text-ink-sky">
                <Icon name={FEATURE_ICON[f.id] ?? "star"} size={20} />
              </span>
              <p className="mt-2 text-h3">{t(`feat.${f.id}.title`)}</p>
              <p className="mt-0.5 text-small text-fg-muted">{t(`feat.${f.id}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <H2 id={SECTIONS.prices}>{t("prices")}</H2>
        <p className="mt-1 text-small text-fg-muted">{t("pricesLead")}</p>
        {courses && courses.length > 0 ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {courses.map((c) => (
              <li key={c.id} className="flex flex-col rounded-card bg-surface p-5 shadow-card ring-1 ring-inset ring-line/70">
                <p className="text-h3">{c.title}</p>
                {c.levels.length > 0 && (
                  <p className="text-caption text-fg-muted">
                    {c.levels.length > 1 ? `${c.levels[0]}–${c.levels.at(-1)}` : c.levels[0]} · {t("days", { n: c.accessDays })}
                  </p>
                )}
                <p className="mt-3 text-display tabular-nums">{c.monthlyPriceUzs === null ? t("free") : t("price", { amount: formatUzs(c.monthlyPriceUzs) })}</p>
                <p className="mt-2 flex-1 text-small text-fg-muted">{c.description}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Card className="mt-4">
            <p className="text-small text-fg-muted">{t("pricesFail")}</p>
          </Card>
        )}
      </section>

      <section className="relative overflow-hidden rounded-card bg-tint-sun p-5 sm:p-6 sm:pr-44">
        <Spot name="teachers" size={150} className="pointer-events-none absolute -bottom-3 -right-2 hidden sm:block" />
        <h2 id="ustozlar" className="scroll-mt-20 text-h1 text-ink-sun">
          {t("teachers")}
        </h2>
        <p className="mt-2 text-body">
          {t("teachersText")}
        </p>
        <Link href={ROUTES.register} className="mt-4 inline-flex h-11 items-center rounded-btn bg-fg px-5 text-small font-semibold text-fg-inverse">
          {t("teacherStart")}
        </Link>
      </section>

      <section>
        <H2 id={SECTIONS.faq}>{t("faqTitle")}</H2>
        <div className="mt-4 divide-y divide-line rounded-card bg-surface shadow-card ring-1 ring-inset ring-line/70">
          {FAQ.map((f, i) => (
            <details key={f.q} className="group px-4 py-2">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-body font-semibold">
                {t(`faq.f${i + 1}.q`)}
                <Icon name="chevron-right" size={20} className="shrink-0 text-fg-muted transition-transform group-open:rotate-90" />
              </summary>
              <p className="mb-2 text-small text-fg-muted">{t(`faq.f${i + 1}.a`)}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-4 text-caption text-fg-muted">
        <Link href="/oferta" className="tap relative hover:text-fg">
          {t("offer")}
        </Link>
        <Link href="/maxfiylik" className="tap relative hover:text-fg">
          {t("privacy")}
        </Link>
        <Link href={G.home} className="tap relative hover:text-fg">
          {t("home")}
        </Link>
      </footer>
    </div>
  );
}
