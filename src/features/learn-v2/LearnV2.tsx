import Link from "next/link";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { DirectionMark } from "@/components/icons/GameBadge";
import { Badge, Card, EmptyState, LevelCard, ProgressBar, SectionHeader } from "@/components/ui-v2";
import { Spot } from "@/components/illustrations/Spot";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/cn";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";
import { OnboardingTrigger } from "@/features/student/components/OnboardingTrigger";
import { OnboardingV2 } from "@/features/student/home-v2/OnboardingV2";
import type { CatalogDirection, Level, Overview, Topic, UserDirection } from "@/features/student/types";

const S = ROUTES.student;
const MAX_DIRECTIONS = 2;

const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-btn bg-fg px-6 text-body font-semibold text-fg-inverse transition-transform active:scale-[0.98]";

/** Nashr qilingan darsi bormi (lessons yo'q — qulflangan mavzu, ma'lumot berilmaydi). */
const hasContent = (t: Topic) => !t.lessons || (!t.lessons.contentPreparing && t.lessons.total > 0);

function levelStats(l: Level) {
  // Mavzular yashirilmaydi: joriy mavzu (yuqoridagi karta) darssiz bo'lsa ham ro'yxatda bo'lishi kerak
  const topics = l.topics;
  const total = topics.reduce((n, t) => n + (t.lessons?.total ?? 0), 0);
  const done = topics.reduce((n, t) => n + (t.lessons?.completed ?? 0), 0);
  return { topics, pct: total ? (done / total) * 100 : l.state === "done" ? 100 : 0 };
}

const href = (dir: UserDirection, level?: string) => {
  const q = new URLSearchParams({ yonalish: dir.slug });
  if (level) q.set("daraja", level);
  return `${S}/directions?${q}`;
};

/* ------------------------------------------------------------------ Mavzular yo'li */

function TopicPath({ dir, level, topics }: { dir: UserDirection; level: Level; topics: Topic[] }) {
  const tr = useTranslations("learn");
  if (level.state === "locked") {
    return (
      <Card className="flex items-center gap-3 text-fg-muted">
        <Icon name="lock" size={22} />
        <p className="text-small">
          {tr("lockedLevel", { n: topics.length })}
        </p>
      </Card>
    );
  }
  return (
    <ol className="relative space-y-3 before:absolute before:bottom-6 before:left-[27px] before:top-6 before:w-0.5 before:bg-line" data-testid="topic-path">
      {topics.map((t) => {
        const paywalled = !!t.paywalled && (t.state === "open" || t.state === "current");
        const open = (t.state === "open" || t.state === "current") && !paywalled;
        const done = !!t.lessons?.topicCompleted;
        const current = t.state === "current" && !paywalled;
        const c = t.lessons;
        const node = (
          <>
            <span
              className={cn(
                "relative z-10 grid size-14 shrink-0 place-items-center rounded-full text-h3 ring-4 ring-canvas",
                done ? "bg-success text-white" : current ? "bg-brand-300 text-fg" : paywalled ? "bg-tint-lilac text-ink-lilac" : open ? "bg-surface text-fg ring-line" : "bg-surface-2 text-fg-subtle",
              )}
            >
              {current && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-brand-300/60 motion-reduce:hidden" />}
              <span className="relative">
                {done ? <Icon name="check" size={24} /> : paywalled ? <Icon name="premium" size={22} /> : !open ? <Icon name="lock" size={20} /> : t.ord}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className={cn("block text-small font-semibold", !open && !paywalled && "text-fg-muted")}>{t.title}</span>
              <span className="mt-0.5 flex items-center gap-2 text-caption text-fg-muted">
                {paywalled ? (
                  <Badge tone="accent" icon="premium">
                    Premium
                  </Badge>
                ) : done ? (
                  tr("done")
                ) : open && c && !hasContent(t) ? (
                  <Badge tone="neutral">{tr("soon")}</Badge>
                ) : open && c ? (
                  tr("lessonsOf", { done: c.completed, total: c.total })
                ) : (
                  tr("locked")
                )}
              </span>
              {open && c && !done && c.completed > 0 && <ProgressBar value={(c.completed / c.total) * 100} label={tr("topicProgress", { title: t.title })} size="sm" className="mt-1.5 max-w-[200px]" />}
            </span>
            {(open || paywalled) && <Icon name="chevron-right" size={20} className="text-fg-subtle" />}
          </>
        );
        const box = cn("flex items-center gap-4 rounded-card p-2 pr-4", current && "bg-surface shadow-card ring-1 ring-inset ring-line/70");
        return (
          <li key={t.id}>
            {paywalled ? (
              <Link href={`${S}/balance?buy=${dir.directionId}`} className={cn(box, "hover:bg-surface")}>
                {node}
              </Link>
            ) : open ? (
              <Link href={`${S}/topic/${t.id}`} className={cn(box, "hover:bg-surface")} aria-current={current ? "step" : undefined}>
                {node}
              </Link>
            ) : (
              <div aria-disabled className={box}>
                {node}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------ Sahifa */

/**
 * Izlan 2.0 "O'rganish" (UI_V2). docs/izlan-2.0/05-QISM-4-ORGANISH.md:
 * yo'nalish chiplari → davom ettirish kartasi → darajalar (LevelCard) → tanlangan darajaning mavzular yo'li.
 * Tanlov URL'da (?yonalish=slug&daraja=A1) — server komponent, orqaga tugmasi to'g'ri ishlaydi.
 */
export async function LearnV2({ searchParams }: { searchParams: Promise<{ yonalish?: string; daraja?: string }> }) {
  await requireRole("STUDENT");
  const [{ yonalish, daraja }, overview, catalog] = await Promise.all([
    searchParams,
    apiGet<Overview>("/learning/overview"),
    apiGet<CatalogDirection[]>("/learning/catalog"),
  ]);
  const dirs = overview.directions;
  const dir = dirs.find((d) => d.slug === yonalish) ?? dirs[0];
  const t = await getTranslations("learn");

  return (
    <div className="mx-auto max-w-[720px] space-y-6 px-4 py-5 sm:px-6 lg:py-8" data-testid="learn-v2">
      <OnboardingV2 catalog={catalog} directions={dirs} autoOpen={false} />

      <header>
        <h1 className="text-display">{t("title")}</h1>
        <p className="mt-1 text-body text-fg-muted">{t("lead")}</p>
      </header>

      {/* Yo'nalish chiplari */}
      {dirs.length > 0 && (
        <nav aria-label={t("directions")} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {dirs.map((d) => {
            const on = d.directionId === dir?.directionId;
            return (
              <Link
                key={d.directionId}
                href={href(d)}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-small font-semibold ring-1 ring-inset transition-colors",
                  on ? "bg-fg text-fg-inverse ring-fg" : "bg-surface text-fg ring-line hover:ring-line-strong",
                )}
              >
                <Icon name={d.kind === "LANGUAGE" ? "language" : "lesson"} size={18} className="max:hidden" />
                <DirectionMark slug={d.slug} title={d.title} className="hidden max:inline-grid" />
                {d.title}
              </Link>
            );
          })}
          {dirs.length < MAX_DIRECTIONS && (
            <OnboardingTrigger
              request={{ step: "pick" }}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-small font-semibold text-fg-muted border-2 border-dashed border-line-strong hover:text-fg"
            >
              <Icon name="plus" size={18} />
              {t("add")}
            </OnboardingTrigger>
          )}
        </nav>
      )}

      {!dir ? (
        <section className="rounded-card bg-brand-300 p-5 sm:p-6">
          <h2 className="text-h1">{t("whatTitle")}</h2>
          <p className="mt-2 text-body text-fg/80">{t("whatText")}</p>
          <OnboardingTrigger request={{ step: "pick" }} className={cn(primaryBtn, "mt-5 w-full sm:w-auto")}>
            {t("pickDirection")}
          </OnboardingTrigger>
        </section>
      ) : dir.currentLevelOrd === null ? (
        <section className="rounded-card bg-tint-sky p-5 sm:p-6">
          <p className="text-small font-semibold text-ink-sky">{dir.title}</p>
          <h2 className="mt-1 text-h1">{t("whichLevel")}</h2>
          <p className="mt-2 text-body text-fg/80">{t("whichLevelText")}</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {dir.placementInProgress && (
              <Link href={`${S}/test/${dir.placementInProgress}`} className={primaryBtn}>
                {t("resumeTest")}
                <Icon name="arrow-right" size={20} />
              </Link>
            )}
            <OnboardingTrigger
              request={{ step: "mode", directionId: dir.directionId }}
              className={cn(primaryBtn, dir.placementInProgress && "bg-surface text-fg ring-1 ring-inset ring-line")}
            >
              {t("pickLevel")}
            </OnboardingTrigger>
          </div>
        </section>
      ) : (
        <ActiveDirection dir={dir} selected={daraja} />
      )}

      <Link href={`${S}/classes`} className="flex items-center gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70">
        <span className="grid size-10 shrink-0 place-items-center rounded-chip bg-tint-lilac text-ink-lilac">
          <Icon name="classes" size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-small font-semibold">{t("classes")}</span>
          <span className="block text-caption text-fg-muted">{t("classesText")}</span>
        </span>
        <Icon name="chevron-right" size={20} className="text-fg-subtle" />
      </Link>
    </div>
  );
}

function ActiveDirection({ dir, selected }: { dir: UserDirection; selected?: string }) {
  const levels = dir.levels.map((l) => ({ level: l, ...levelStats(l) }));
  const current = levels.find((x) => x.level.state === "current") ?? levels[0];
  const active = levels.find((x) => x.level.code === selected) ?? current;
  const topic = dir.currentTopic;
  const t = useTranslations("learn");

  return (
    <>
      {/* Davom ettirish kartasi */}
      {topic && (
        <section className="rounded-card bg-brand-300 p-5 sm:p-6" data-testid="learn-hero">
          <p className="text-small font-semibold text-fg/75">
            {topic.levelCode} · {t("topicN", { n: topic.ord })}
          </p>
          <h2 className="mt-1 text-h1">{topic.title}</h2>
          <p className="mt-2 text-small text-fg/75">
            {dir.levelAccess === "OPEN" ? t("openAccess") : t("seqAccess")}
          </p>
          <Link href={`${S}/topic/${topic.id}`} className={cn(primaryBtn, "mt-5 w-full sm:w-auto")}>
            {t("resume")}
            <Icon name="arrow-right" size={20} />
          </Link>
        </section>
      )}

      {/* Darajalar */}
      <section aria-labelledby="darajalar-h">
        <SectionHeader title={<span id="darajalar-h">{t("levels")}</span>} />
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {levels.map(({ level, topics, pct }, i) => (
            <LevelCard
              key={level.code}
              href={href(dir, level.code)}
              index={i + 1}
              code={level.code}
              title={level.title}
              topics={topics.length}
              percent={pct}
              locked={level.state === "locked"}
              current={level.code === active?.level.code}
            />
          ))}
        </div>
      </section>

      {/* Tanlangan darajaning mavzulari */}
      {active && (
        <section aria-labelledby="mavzular-h">
          <SectionHeader
            title={
              <span id="mavzular-h">
                {active.level.code} · {active.level.title}
              </span>
            }
          />
          {active.level.summary && <p className="mt-1 text-small text-fg-muted">{active.level.summary}</p>}
          <div className="mt-4">
            {active.topics.length ? (
              <TopicPath dir={dir} level={active.level} topics={active.topics} />
            ) : (
              <EmptyState
                art={<Spot name="soon" size={140} className="mb-2" />}
                title={t("topicsSoon")}
                text={t("topicsSoonText")}
              />
            )}
          </div>
        </section>
      )}

      <OnboardingTrigger
        request={{ step: "mode", directionId: dir.directionId }}
        className="flex w-full items-center gap-3 rounded-card bg-surface p-4 text-left shadow-card ring-1 ring-inset ring-line/70"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-chip bg-tint-sky text-ink-sky">
          <Icon name="test" size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-small font-semibold">{t("retake")}</span>
          <span className="block text-caption text-fg-muted">{t("retakeText")}</span>
        </span>
        <Icon name="chevron-right" size={20} className="text-fg-subtle" />
      </OnboardingTrigger>
    </>
  );
}
