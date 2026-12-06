import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Avatar, Badge, Button, Card, EmptyState, PromoCard, SectionHeader } from "@/components/ui-v2";
import { Spot } from "@/components/illustrations/Spot";
import { ROUTES } from "@/config/routes";
import { GUEST_ROUTES as G } from "@/features/student/shell-v2/nav";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { publicGet } from "@/server/api";
import { GatedRow, GuestHomeEffects, SavedResultOr } from "./GuestClient";
import type { PublicBoard, PublicDirection } from "./types";

/**
 * Mehmon rejimi sahifalari (docs/izlan-2.0/08-QISM-7): landing o'rniga ilovaning o'zi.
 * Ma'lumot — ochiq endpointlar (/public/*); server ishlamasa bo'limlar bo'sh holatga tushadi, sahifa yiqilmaydi.
 */

const MEDAL = ["bg-warning text-white", "bg-[#C0C7D2] text-fg", "bg-[#D9A37A] text-white"];

const testHref = (dirs: PublicDirection[]) => {
  const d = dirs.find((x) => x.placementReady);
  return d ? `${G.test}?yonalish=${encodeURIComponent(d.slug)}` : G.test;
};

async function BoardList({ board, limit }: { board: PublicBoard; limit: number }) {
  const [t, locale] = await Promise.all([getTranslations("guest.home"), getLocale()]);
  const top = board.entries.slice(0, limit);
  if (top.length === 0) return <p className="mt-2 text-small text-fg">{t("noLeaders")}</p>;
  return (
    <ol className="mt-3 space-y-2">
      {top.map((e, i) => (
        <li key={`${e.rank}-${e.name}`} className="flex items-center gap-3 rounded-[14px] bg-white/70 px-3 py-2">
          <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-caption font-bold", MEDAL[i] ?? "bg-surface-2 text-fg-muted")}>{e.rank}</span>
          <Avatar name={e.initials.split("").join(" ")} size={32} />
          <span className="min-w-0 flex-1 truncate text-small font-semibold">{e.name}</span>
          <span className="text-small font-semibold tabular-nums">{formatNumber(e.xp, locale)} XP</span>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ Asosiy ("/") */

export async function GuestHome() {
  const [catalog, board] = await Promise.all([publicGet<PublicDirection[]>("/public/catalog"), publicGet<PublicBoard>("/public/leaderboard?scope=week")]);
  const dirs = catalog ?? [];
  const [t, tc, locale] = await Promise.all([getTranslations("guest.home"), getTranslations("common"), getLocale()]);
  const price = (d: PublicDirection) => (d.monthlyPriceUzs ? t("freeStart", { price: formatNumber(d.monthlyPriceUzs, locale) }) : t("free"));
  return (
    <div className="mx-auto max-w-[720px] space-y-6 overflow-x-clip px-4 py-5 sm:px-6 lg:py-8" data-testid="guest-home">
      <GuestHomeEffects />
      <SavedResultOr
        fallback={
          <section className="relative overflow-hidden rounded-card bg-brand-300 p-5 sm:p-7">
            <Badge tone="neutral" icon="test" className="bg-white/70">
              {t("badge")}
            </Badge>
            <h1 className="mt-3 max-w-[16ch] text-display">{t("title")}</h1>
            <p className="mt-2 max-w-md text-body text-fg/80">{t("lead")}</p>
            <div className="mt-5 grid gap-2 sm:flex">
              <Link
                href={testHref(dirs)}
                className="inline-flex h-14 items-center justify-center gap-2 rounded-btn bg-fg px-6 text-body font-semibold text-fg-inverse transition-transform active:scale-[0.98]"
                data-testid="guest-start-test"
              >
                {t("startTest")}
                <Icon name="arrow-right" size={20} />
              </Link>
              <Link href={G.learn} className="inline-flex h-14 items-center justify-center rounded-btn bg-white/70 px-6 text-body font-semibold">
                {t("courses")}
              </Link>
            </div>
            <Icon name="learn" size={120} className="pointer-events-none absolute -right-5 -top-5 hidden text-fg/10 sm:block" />
          </section>
        }
      />

      <ol className="grid grid-cols-3 gap-2 sm:gap-3" aria-label={t("howAria")}>
        {[
          { icon: "test" as const, t: t("step1"), d: t("step1d") },
          { icon: "lesson" as const, t: t("step2"), d: t("step2d") },
          { icon: "compete" as const, t: t("step3"), d: t("step3d") },
        ].map((s, i) => (
          <li key={s.t} className="rounded-card bg-surface p-3 text-center shadow-card ring-1 ring-inset ring-line/70 sm:p-4">
            <span className="mx-auto grid size-10 place-items-center rounded-full bg-tint-sky text-ink-sky">
              <Icon name={s.icon} size={20} />
            </span>
            <p className="mt-2 text-small font-bold">
              {i + 1}. {s.t}
            </p>
            <p className="text-caption text-fg-muted">{s.d}</p>
          </li>
        ))}
      </ol>

      {dirs.length > 0 && (
        <section aria-labelledby="yon-h">
          <SectionHeader title={<span id="yon-h">{t("directions")}</span>} />
          <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3">
            {dirs.map((d) => (
              <li key={d.id}>
                <Link
                  href={`${G.learn}?yonalish=${encodeURIComponent(d.slug)}`}
                  className="flex items-center gap-4 rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 transition-transform active:scale-[0.99]"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-tint-sky text-ink-sky">
                    <Icon name="language" size={24} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-h3">{d.title}</span>
                    <span className="block truncate text-small text-fg-muted">
                      {d.levels[0]?.code}–{d.levels.at(-1)?.code} · {price(d)}
                    </span>
                  </span>
                  <Icon name="chevron-right" size={22} className="text-fg-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {board && (
        <section className="rounded-card bg-tint-mint p-5 sm:p-6" aria-labelledby="top-h" data-testid="guest-top">
          <div className="flex items-center justify-between gap-3">
            <h2 id="top-h" className="text-h2 text-ink-mint">
              {t("leaders")}
            </h2>
            <Link href={G.compete} className="tap relative inline-flex items-center gap-0.5 text-small font-semibold text-ink-mint">
              {tc("all")}
              <Icon name="chevron-right" size={18} />
            </Link>
          </div>
          <BoardList board={board} limit={3} />
        </section>
      )}

      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <PromoCard
          tint="lilac"
          className="w-[86%] shrink-0 snap-start sm:w-[calc(50%-6px)]"
          title="Premium"
          text={t("premiumText")}
          action={
            <Button asChild size="sm">
              <Link href={`${G.about}#narxlar`}>{t("prices")}</Link>
            </Button>
          }
          art={<Spot name="premium" size={136} className="-mb-3 -mr-3" />}
        />
        <PromoCard
          tint="sun"
          className="w-[86%] shrink-0 snap-start sm:w-[calc(50%-6px)]"
          title={t("teachers")}
          text={t("teachersText")}
          action={
            <Button asChild size="sm">
              <Link href={`${G.about}#ustozlar`}>{tc("details")}</Link>
            </Button>
          }
          art={<Spot name="teachers" size={136} className="-mb-3 -mr-3" />}
        />
      </div>

      <GuestFooter />
    </div>
  );
}

async function GuestFooter() {
  const t = await getTranslations("guest.home");
  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-2 text-caption text-fg-muted">
      <Link href={G.about} className="tap relative hover:text-fg">
        {t("about")}
      </Link>
      <Link href="/oferta" className="tap relative hover:text-fg">
        {t("offer")}
      </Link>
      <Link href="/maxfiylik" className="tap relative hover:text-fg">
        {t("privacy")}
      </Link>
    </footer>
  );
}

/* ------------------------------------------------------------------ O'rganish ("/kurslar") */

export async function GuestLearn({ slug, daraja }: { slug?: string; daraja?: string }) {
  const dirs = (await publicGet<PublicDirection[]>("/public/catalog")) ?? [];
  const t = await getTranslations("guest.learn");
  const d = dirs.find((x) => x.slug === slug) ?? dirs[0];
  if (!d) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-10">
        <EmptyState art={<Spot name="soon" size={140} className="mb-2" />} title={t("empty")} text={t("emptyText")} />
      </div>
    );
  }
  const level = d.levels.find((l) => l.code === daraja) ?? d.levels[0];
  const q = (lv: string) => `${G.learn}?yonalish=${encodeURIComponent(d.slug)}&daraja=${encodeURIComponent(lv)}`;

  return (
    <div className="mx-auto max-w-[720px] space-y-6 px-4 py-5 sm:px-6 lg:py-8" data-testid="guest-learn">
      <div>
        <h1 className="text-display">{t("title")}</h1>
        <p className="mt-1 text-body text-fg-muted">{t("lead")}</p>
      </div>

      {dirs.length > 1 && (
        <nav aria-label={t("direction")} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {dirs.map((x) => (
            <Link
              key={x.id}
              href={`${G.learn}?yonalish=${encodeURIComponent(x.slug)}`}
              aria-current={x.id === d.id ? "page" : undefined}
              className={cn("inline-flex h-11 shrink-0 items-center rounded-full px-4 text-small font-semibold", x.id === d.id ? "bg-fg text-fg-inverse" : "bg-surface ring-1 ring-inset ring-line")}
            >
              {x.title}
            </Link>
          ))}
        </nav>
      )}

      {d.placementReady && (
        <section className="flex flex-col gap-4 rounded-card bg-tint-sky p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <h2 className="text-h2 text-ink-sky">{t("whichLevel")}</h2>
            <p className="mt-1 text-small text-fg">{t("whichLevelText")}</p>
          </div>
          <Button asChild size="lg">
            <Link href={`${G.test}?yonalish=${encodeURIComponent(d.slug)}`}>{t("startTest")}</Link>
          </Button>
        </section>
      )}

      <nav aria-label={t("level")} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {d.levels.map((l) => (
          <Link
            key={l.code}
            href={q(l.code)}
            aria-current={l.code === level?.code ? "page" : undefined}
            className={cn(
              "flex flex-col items-center rounded-card py-3 text-center ring-inset transition-colors",
              l.code === level?.code ? "bg-brand-300 ring-2 ring-brand-500" : "bg-surface ring-1 ring-line hover:ring-line-strong",
            )}
          >
            <span className="text-h2">{l.code}</span>
            <span className="line-clamp-1 px-1 text-caption text-fg-muted">{l.title}</span>
          </Link>
        ))}
      </nav>

      {level && (
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-h2">
                {level.code} · {level.title}
              </h2>
              {level.summary && <p className="mt-1 text-small text-fg-muted">{level.summary}</p>}
            </div>
            <Badge tone="neutral">{t("topics", { n: level.topics.length })}</Badge>
          </div>
          {level.canDo.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {level.canDo.slice(0, 4).map((c) => (
                <li key={c} className="flex items-start gap-2 text-small">
                  <Icon name="check" size={18} className="mt-px shrink-0 text-success-700" />
                  {c}
                </li>
              ))}
            </ul>
          )}
          {level.topics.length > 0 && (
            <ol className="mt-4 divide-y divide-line border-t border-line">
              {level.topics.map((tp) => (
                <li key={tp.id}>
                  <GatedRow
                    source="topic"
                    reason={t("topicGate", { topic: tp.title })}
                    title={
                      <>
                        <span className="mr-2 text-fg-muted tabular-nums">{tp.ord}.</span>
                        {tp.title}
                      </>
                    }
                    className="rounded-none px-1"
                  />
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Reyting ("/reyting") */

export async function GuestBoard({ davr }: { davr?: string }) {
  const scope = davr === "umumiy" ? "all" : "week";
  const board = await publicGet<PublicBoard>(`/public/leaderboard?scope=${scope}`);
  const [t, tc, locale] = await Promise.all([getTranslations("guest.board"), getTranslations("common"), getLocale()]);
  return (
    <div className="mx-auto max-w-[720px] space-y-5 px-4 py-5 sm:px-6 lg:py-8" data-testid="guest-board">
      <div>
        <h1 className="text-display">{t("title")}</h1>
        <p className="mt-1 text-body text-fg-muted">
          {scope === "week" ? t("weekLead") : t("allLead")} {t("privacy")}
        </p>
      </div>
      <nav aria-label={t("period")} className="inline-flex rounded-full bg-surface-2 p-1">
        {(
          [
            ["hafta", t("week"), scope === "week"],
            ["umumiy", t("all"), scope === "all"],
          ] as const
        ).map(([qv, label, on]) => (
          <Link
            key={qv}
            href={`${G.compete}?davr=${qv}`}
            aria-current={on ? "page" : undefined}
            className={cn("tap relative inline-flex h-9 items-center rounded-full px-5 text-small font-semibold transition-colors", on ? "bg-surface text-fg shadow-card" : "text-fg-muted")}
          >
            {label}
          </Link>
        ))}
      </nav>
      <section className="rounded-card bg-tint-mint p-5 sm:p-6">
        <h2 className="text-h2 text-ink-mint">{t("top10")}</h2>
        {board ? <BoardList board={board} limit={10} /> : <p className="mt-2 text-small">{t("unavailable")}</p>}
        {board && board.participants > 0 && <p className="mt-3 text-caption text-fg-muted">{t("participants", { n: formatNumber(board.participants, locale) })}</p>}
      </section>
      <section className="flex flex-col gap-3 rounded-card bg-fg p-5 text-fg-inverse sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h2 className="text-h3">{t("joinTitle")}</h2>
          <p className="mt-1 text-small opacity-80">{t("joinText")}</p>
        </div>
        <Link href={ROUTES.register} className="inline-flex h-12 items-center justify-center rounded-btn bg-brand-300 px-5 text-body font-semibold text-fg">
          {tc("startFree")}
        </Link>
      </section>
    </div>
  );
}
