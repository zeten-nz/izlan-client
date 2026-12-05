import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Badge, Button, Card, ProgressBar, ProgressRing, PromoCard, SectionHeader, type Tint } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import type { NotebookSummary } from "@/features/notebook/types";
import type { LevelInfo } from "@/features/profile/types";
import { cn } from "@/lib/cn";
import { apiGet } from "@/server/api";
import { TopStudents } from "@/features/compete/TopStudents";
import type { LeaderboardView } from "@/features/compete/types";
import { requireRole } from "@/server/session";
import { OnboardingV2 } from "./OnboardingV2";
import { OnboardingTrigger } from "../components/OnboardingTrigger";
import type { CatalogDirection, LessonItem, NextLessons, Overview, ProgressSummary } from "../types";

const S = ROUTES.student;
const MAX_DIRECTIONS = 2;
const lessonHref = (id: string) => `${S}/lesson/${id}?from=topic`;

/** Ustoz sinflari — faqat kerakli maydonlar (to'liq tur classroom modulida). Endpoint bo'lmasa — bo'sh ro'yxat. */
type HomeClass = { id: string; name: string; teacherName: string; unreadReplies: number; lessons: Array<{ id: string; title: string; completed: boolean }> };

const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-btn bg-fg px-6 text-body font-semibold text-fg-inverse transition-transform active:scale-[0.98]";

/* ------------------------------------------------------------------ Hero (3 holat) */

function HeroShell({ tint, eyebrow, title, children }: { tint: Tint; eyebrow: ReactNode; title: ReactNode; children: ReactNode }) {
  const bg = { mint: "bg-brand-300", sky: "bg-tint-sky", sun: "bg-tint-sun", lilac: "bg-tint-lilac", peach: "bg-tint-peach", rose: "bg-tint-rose" }[tint];
  return (
    <section className={cn("rounded-card p-5 sm:p-6", bg)} data-testid="home-hero">
      <div className="text-small font-semibold text-fg/75">{eyebrow}</div>
      <h2 className="mt-1 text-h1 text-fg">{title}</h2>
      {children}
    </section>
  );
}

function LessonHero({ item }: { item: LessonItem }) {
  const resume = item.status === "continue";
  const topicPct = item.topic.lessons.total ? (item.topic.lessons.completed / item.topic.lessons.total) * 100 : 0;
  return (
    <HeroShell
      tint="mint"
      eyebrow={
        <>
          {item.direction.title} · {item.levelCode} · {item.topic.ord}-mavzu
        </>
      }
      title={item.title}
    >
      <p className="mt-1 text-small text-fg/75">{item.topic.title}</p>
      <div className="mt-4 flex items-center gap-3">
        <ProgressBar value={resume ? item.reviewPct : topicPct} label={resume ? "Dars jarayoni" : "Mavzu jarayoni"} className="bg-white/60" />
        <span className="shrink-0 text-small font-semibold tabular-nums">
          {resume ? `${item.reviewPct}%` : `${item.topic.lessons.completed}/${item.topic.lessons.total}`}
        </span>
      </div>
      <Link href={lessonHref(item.lessonId)} className={cn(primaryBtn, "mt-5 w-full sm:w-auto")} data-testid="hero-cta">
        {resume ? "Davom etish" : "Darsni boshlash"}
        <Icon name="arrow-right" size={20} />
      </Link>
    </HeroShell>
  );
}

/* ------------------------------------------------------------------ Kichik bloklar */

function QuickCard({ href, icon, tint, title, count, hint }: { href: string; icon: IconName; tint: string; title: string; count: number; hint: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 transition-[transform,box-shadow] hover:shadow-raised active:scale-[0.99]"
    >
      <span className={cn("grid size-10 place-items-center rounded-chip", tint)}>
        <Icon name={icon} size={22} />
      </span>
      <span className="mt-3 text-h2 tabular-nums">{count}</span>
      <span className="text-small font-semibold">{title}</span>
      <span className="mt-0.5 text-caption text-fg-muted">{hint}</span>
    </Link>
  );
}

const Art = ({ icon, cls }: { icon: IconName; cls: string }) => (
  <span className={cn("mb-[-14px] mr-[-10px] grid size-28 place-items-center rounded-full bg-white/70", cls)}>
    <Icon name={icon} size={56} />
  </span>
);

/* ------------------------------------------------------------------ Sahifa */

/**
 * Izlan 2.0 "Asosiy" (UI_V2). docs/izlan-2.0/04-QISM-3-ASOSIY.md — birinchi ekran bitta savolga javob beradi:
 * "Hozir nima qilaman?". Eski StudentHome o'zgarmagan (bayroq o'chiq bo'lsa u chiqadi).
 * "Kontent tayyorlanmoqda" bloki bu yerda hech qachon chiqmaydi: dars bo'lmasa — takrorlash/grammatika taklif qilinadi.
 */
export async function HomeV2() {
  const user = await requireRole("STUDENT");
  const [overview, catalog, next, progress, xp, notebook, classesRes, board] = await Promise.all([
    apiGet<Overview>("/learning/overview"),
    apiGet<CatalogDirection[]>("/learning/catalog"),
    apiGet<NextLessons>("/learning/next-lessons"),
    apiGet<ProgressSummary>("/learning/progress"),
    apiGet<{ xpBalance: number; totalXpEarned: number; level: LevelInfo }>("/xp/summary"),
    apiGet<NotebookSummary>("/notebook/summary"),
    apiGet<{ classes: HomeClass[] }>("/learning/classes").catch(() => ({ classes: [] as HomeClass[] })),
    // Reyting ixtiyoriy: endpoint ishlamasa vidjet yashirinadi, sahifa yiqilmaydi
    apiGet<LeaderboardView>("/leaderboard?scope=week").catch(() => null),
  ]);
  const classes = classesRes.classes;
  const unreadReplies = classes.reduce((n, c) => n + c.unreadReplies, 0);

  const hasDirections = overview.directions.length > 0;
  const autoOpen = !hasDirections && !overview.promptDismissed && classes.length === 0;
  const pendingDirection = overview.directions.find((d) => d.currentLevelOrd === null);
  const lead = next.continue ?? next.next[0] ?? null;
  const upNext = next.next.filter((l) => l.lessonId !== lead?.lessonId).slice(0, 3);

  const { streak, activeDays7, days } = progress.activity;
  const today = days.at(-1);
  const activeToday = (today?.events ?? 0) > 0;
  const level = xp.level;

  // Darssiz yo'nalish ham ko'rinadi ("Darslar tez kunda") — aks holda tanlangan yo'nalish g'oyib bo'lib qoladi
  const myDirections = progress.directions;
  const placementReady = catalog.some((c) => c.placementReady);

  return (
    <div className="mx-auto max-w-[720px] space-y-6 px-4 py-5 sm:px-6 lg:py-8" data-testid="home-v2">
      <OnboardingV2 catalog={catalog} directions={overview.directions} autoOpen={autoOpen} />

      <header>
        <p className="text-small text-fg-muted">Xush kelibsiz,</p>
        <h1 className="text-display">{user.firstName}</h1>
      </header>

      {/* 1. Asosiy karta — holatga qarab bittasi */}
      {!hasDirections ? (
        <HeroShell tint="mint" eyebrow="Boshlash" title="Nimani o‘rganamiz?">
          <p className="mt-2 text-body text-fg/80">
            Fan yoki til tanlang{placementReady ? " — darajangizni 3 daqiqada aniqlab, shaxsiy yo‘l tuzamiz." : "."}
          </p>
          <OnboardingTrigger request={{ step: "pick" }} className={cn(primaryBtn, "mt-5 w-full sm:w-auto")}>
            Yo‘nalish tanlash
          </OnboardingTrigger>
        </HeroShell>
      ) : lead ? (
        <LessonHero item={lead} />
      ) : next.pendingLevel && pendingDirection ? (
        <HeroShell tint="sky" eyebrow={pendingDirection.title} title="Qaysi darajadan boshlaymiz?">
          <p className="mt-2 text-body text-fg/80">Darajangizni aniqlang yoki noldan boshlang — darslar shunga qarab tanlanadi.</p>
          <OnboardingTrigger request={{ step: "mode", directionId: pendingDirection.directionId }} className={cn(primaryBtn, "mt-5 w-full sm:w-auto")}>
            Darajani tanlash
          </OnboardingTrigger>
        </HeroShell>
      ) : (
        <HeroShell
          tint="sun"
          eyebrow={next.allDone ? "Barcha ochiq darslar tugatildi" : "Bugungi takrorlash"}
          title={notebook.mistakes > 0 ? `${notebook.mistakes} ta xato ustida ishlang` : notebook.vocabulary > 0 ? `${notebook.vocabulary} ta so‘zni takrorlang` : "Grammatikani mustahkamlang"}
        >
          <p className="mt-2 text-body text-fg/80">Yangi darslar qo‘shilganda shu yerda birinchi bo‘lib ko‘rasiz.</p>
          <Link
            href={notebook.mistakes > 0 ? `${S}/notebook?bolim=xatolar` : notebook.vocabulary > 0 ? `${S}/notebook?bolim=lugat` : ROUTES.grammar}
            className={cn(primaryBtn, "mt-5 w-full sm:w-auto")}
            data-testid="hero-cta"
          >
            Boshlash
            <Icon name="arrow-right" size={20} />
          </Link>
        </HeroShell>
      )}

      {/* 2. Kunlik faollik + daraja */}
      <Card className="flex items-center gap-4">
        <ProgressRing value={(activeDays7 / 7) * 100} label={`So'nggi 7 kunda ${activeDays7} kun faol`} size={68}>
          <span className="text-small font-semibold tabular-nums">{activeDays7}/7</span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-h3">
            <Icon name="streak" size={20} filled={streak > 0} className={streak > 0 ? "text-warning" : "text-fg-subtle"} />
            {streak > 0 ? `${streak} kunlik seriya` : "Seriyani bugun boshlang"}
          </p>
          <p className="mt-0.5 text-small text-fg-muted">
            {activeToday ? "Bugun mashq qildingiz — barakalla!" : "Bugun bitta dars yoki mashq seriyani saqlaydi."}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Badge tone="accent" icon="xp" className="shrink-0 whitespace-nowrap">
              {level.level}-daraja
            </Badge>
            <ProgressBar value={level.progressPct} label="Keyingi darajagacha" tone="accent" size="sm" />
          </div>
        </div>
      </Card>

      {/* 3. Ustoz darslari (sinfda bo'lsa) */}
      {classes.length > 0 && (
        <section aria-labelledby="sinf-h">
          <SectionHeader
            title={<span id="sinf-h">Ustoz darslari</span>}
            action={
              <Link href={`${S}/classes`} className="text-small font-semibold text-accent">
                Hammasi
              </Link>
            }
          />
          <div className="mt-3 space-y-2">
            {unreadReplies > 0 && (
              <Link href={`${S}/questions`} className="flex items-center gap-3 rounded-card bg-tint-sky p-4 text-ink-sky">
                <Icon name="questions" size={22} />
                <span className="flex-1 text-small font-semibold">{unreadReplies} ta yangi javob</span>
                <Icon name="chevron-right" size={20} />
              </Link>
            )}
            {classes.map((c) => {
              const nextLesson = c.lessons.find((l) => !l.completed);
              const done = c.lessons.filter((l) => l.completed).length;
              return (
                <Link
                  key={c.id}
                  href={nextLesson ? `${S}/lesson/${nextLesson.id}?from=class` : `${S}/classes`}
                  className="flex items-center gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-chip bg-tint-lilac text-ink-lilac">
                    <Icon name="classes" size={22} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-small font-semibold">{nextLesson ? nextLesson.title : "Barcha darslar tugatildi"}</span>
                    <span className="block truncate text-caption text-fg-muted">
                      {c.name} · {c.teacherName} · {done}/{c.lessons.length}
                    </span>
                  </span>
                  <Icon name="chevron-right" size={20} className="text-fg-subtle" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Xatolar va lug'at — ikkita kichik karta */}
      {hasDirections && (
        <div className="grid grid-cols-2 gap-3">
          <QuickCard
            href={`${S}/notebook?bolim=xatolar`}
            icon="goal"
            tint="bg-tint-rose text-ink-rose"
            title="Xatolar"
            count={notebook.mistakes}
            hint={notebook.mistakes ? "Qayta ishlang" : "Xato yo‘q"}
          />
          <QuickCard
            href={`${S}/notebook?bolim=lugat`}
            icon="notebook"
            tint="bg-tint-sky text-ink-sky"
            title="Lug‘at"
            count={notebook.vocabulary}
            hint={notebook.vocabulary ? "Takrorlang" : "So‘z saqlang"}
          />
        </div>
      )}

      {/* 5. Keyingi darslar */}
      {upNext.length > 0 && (
        <section aria-labelledby="keyingi-h">
          <SectionHeader title={<span id="keyingi-h">Keyingi darslar</span>} />
          <ul className="mt-3 space-y-2" data-testid="next-lessons">
            {upNext.map((l) => (
              <li key={l.lessonId}>
                <Link href={lessonHref(l.lessonId)} className="flex items-center gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70">
                  <span className="grid size-10 shrink-0 place-items-center rounded-chip bg-brand-100 text-brand-800">
                    <Icon name="lesson" size={22} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-small font-semibold">{l.title}</span>
                    <span className="block truncate text-caption text-fg-muted">
                      {l.levelCode} · {l.topic.title}
                    </span>
                  </span>
                  {l.status === "continue" ? <Badge tone="brand">{l.reviewPct}%</Badge> : <Icon name="chevron-right" size={20} className="text-fg-subtle" />}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 5b. Hafta yetakchilari (Qism 5) */}
      {board && <TopStudents board={board} />}

      {/* 6. Karusel: Premium · Musobaqa · Grammatika */}
      <section aria-label="Takliflar" className="-mx-4 sm:mx-0">
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:px-0 [&::-webkit-scrollbar]:hidden">
          <PromoCard
            tint="lilac"
            className="w-[86%] shrink-0 snap-start sm:w-[calc(50%-6px)]"
            title="Premium"
            text="Barcha darslar, cheklovsiz mashq va daraja sertifikati."
            action={
              <Button asChild size="sm">
                <Link href={`${S}/balance`}>Batafsil</Link>
              </Button>
            }
            art={<Art icon="premium" cls="text-ink-lilac" />}
          />
          <PromoCard
            tint="sky"
            className="w-[86%] shrink-0 snap-start sm:w-[calc(50%-6px)]"
            title="Musobaqa"
            text="XP to‘plang, darajangizni oshiring va boshqalar bilan bellashing."
            action={
              <Button asChild size="sm">
                <Link href={`${S}/compete`}>Ochish</Link>
              </Button>
            }
            art={<Art icon="compete" cls="text-ink-sky" />}
          />
          <PromoCard
            tint="sun"
            className="w-[86%] shrink-0 snap-start sm:w-[calc(50%-6px)]"
            title="Grammatika"
            text="Qoidalar misollar bilan — istalgan vaqtda qaytib ko‘ring."
            action={
              <Button asChild size="sm">
                <Link href={ROUTES.grammar}>O‘qish</Link>
              </Button>
            }
            art={<Art icon="grammar" cls="text-ink-sun" />}
          />
        </div>
      </section>

      {/* 7. Yo'nalishlarim */}
      {hasDirections && (
        <section aria-labelledby="yonalish-h">
          <SectionHeader
            title={<span id="yonalish-h">Yo‘nalishlarim</span>}
            action={
              <Link href={`${S}/directions`} className="text-small font-semibold text-accent">
                Xarita
              </Link>
            }
          />
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {myDirections.map((d) => (
              <Link
                key={d.directionId}
                href={`${S}/directions`}
                className="rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 transition-shadow hover:shadow-raised"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-h3">{d.title}</span>
                  {d.levelCode && <Badge tone="brand">{d.levelCode}</Badge>}
                </div>
                <ProgressBar value={d.lessonsTotal ? (d.lessonsCompleted / d.lessonsTotal) * 100 : 0} label={`${d.title} jarayoni`} className="mt-3" size="sm" />
                <p className="mt-1.5 text-caption text-fg-muted">{d.lessonsTotal ? `${d.lessonsCompleted} / ${d.lessonsTotal} dars` : "Darslar tez kunda"}</p>
              </Link>
            ))}
            {overview.directions.length < MAX_DIRECTIONS && (
              <OnboardingTrigger
                request={{ step: "pick" }}
                className="flex min-h-[104px] items-center justify-center gap-2 rounded-card border-2 border-dashed border-line-strong text-small font-semibold text-fg-muted transition-colors hover:border-fg hover:text-fg"
              >
                <Icon name="plus" size={20} />
                Yo‘nalish qo‘shish
              </OnboardingTrigger>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
