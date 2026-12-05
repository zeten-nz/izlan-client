import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import { Avatar, Card, EmptyState } from "@/components/ui-v2";
import { Spot } from "@/components/illustrations/Spot";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/cn";
import { apiGet } from "@/server/api";
import { withMe, type LeaderboardEntry, type LeaderboardView } from "./types";

const S = ROUTES.student;
const fmt = (n: number) => n.toLocaleString("uz-UZ").replace(/,/g, " ");

const PODIUM = [
  { place: 2, h: "h-16", ring: "ring-[#C0C7D2]", block: "bg-surface-2 text-fg-muted" },
  { place: 1, h: "h-24", ring: "ring-warning", block: "bg-tint-sun text-ink-sun" },
  { place: 3, h: "h-12", ring: "ring-[#D9A37A]", block: "bg-tint-peach text-ink-peach" },
];

function Name({ e, className }: { e: LeaderboardEntry; className?: string }) {
  const label = e.isMe ? `${e.name} (siz)` : e.name;
  return e.username ? (
    <Link href={`/u/${e.username}`} className={cn("truncate hover:underline", className)}>
      {label}
    </Link>
  ) : (
    <span className={cn("truncate", className)}>{label}</span>
  );
}

function Podium({ top }: { top: LeaderboardEntry[] }) {
  return (
    <div className="grid grid-cols-3 items-end gap-2 pt-4" data-testid="podium">
      {PODIUM.map(({ place, h, ring, block }) => {
        const e = top[place - 1];
        if (!e) return <div key={place} />;
        return (
          <div key={place} className="flex min-w-0 flex-col items-center text-center">
            {place === 1 && <Icon name="medal" size={22} filled className="mb-1 text-warning" />}
            <Avatar name={e.initials.split("").join(" ")} size={place === 1 ? 64 : 52} className={cn("ring-4", ring)} />
            <Name e={e} className="mt-2 block max-w-full text-small font-semibold" />
            <span className="text-caption text-fg-muted tabular-nums">{fmt(e.xp)} XP</span>
            <div className={cn("mt-2 grid w-full place-items-center rounded-t-[14px] text-h1 font-bold", h, block, e.isMe && "ring-2 ring-inset ring-brand-500")}>{e.rank}</div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Reyting (Qism 5.8): Hafta / Umumiy, podium top-3, ro'yxat, pastda yopishqoq "Siz: N-o'rin".
 * Sinf/viloyat kesimi — keyingi bosqich (sinf modeli commit qilingach, viloyat maydoni hali yo'q).
 */
export async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ davr?: string }> }) {
  const { davr } = await searchParams;
  const scope = davr === "umumiy" ? "all" : "week";
  const v = await apiGet<LeaderboardView>(`/leaderboard?scope=${scope}`);
  const entries = withMe(v);
  const top = entries.slice(0, 3);
  const rest = entries.slice(3);
  const meInList = v.entries.some((e) => e.isMe);

  return (
    <div className="mx-auto max-w-[720px] px-4 py-5 sm:px-6 lg:py-8" data-testid="leaderboard">
      <div className="flex items-center gap-2">
        <Link href={`${S}/compete`} aria-label="Musobaqaga qaytish" className="-ml-2 grid size-10 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg">
          <Icon name="chevron-left" size={24} />
        </Link>
        <h1 className="text-display">Reyting</h1>
      </div>
      <p className="mt-1 text-body text-fg-muted">
        {scope === "week" ? "Shu hafta to‘plangan XP. Har dushanba yangidan boshlanadi." : "Butun vaqt davomida to‘plangan XP."}
      </p>
      <p className="mt-1 text-caption text-fg-muted">
        Profili yopiq o‘quvchilar taxallus bilan ko‘rinadi. Ismingizni ko‘rsatish —{" "}
        <Link href={`${S}/account`} className="font-semibold text-accent">
          Profil sozlamalari
        </Link>
        .
      </p>

      <nav aria-label="Davr" className="mt-4 inline-flex rounded-full bg-surface-2 p-1">
        {[
          ["hafta", "Hafta", scope === "week"],
          ["umumiy", "Umumiy", scope === "all"],
        ].map(([q, label, on]) => (
          <Link
            key={q as string}
            href={`${S}/compete/reyting?davr=${q}`}
            aria-current={on ? "page" : undefined}
            className={cn("inline-flex h-9 items-center rounded-full px-5 text-small font-semibold transition-colors", on ? "bg-surface text-fg shadow-card" : "text-fg-muted")}
          >
            {label}
          </Link>
        ))}
      </nav>

      {v.entries.length === 0 ? (
        <EmptyState
          className="mt-8"
          art={<Spot name="board-empty" size={140} className="mb-2" />}
          title="Reyting hali bo‘sh"
          text={scope === "week" ? "Shu hafta birinchi bo‘lib dars tugating — ro‘yxat boshida siz bo‘lasiz." : "Dars tugatib XP to‘plang."}
          action={
            <Link href={`${S}/directions`} className="inline-flex h-11 items-center rounded-btn bg-fg px-5 text-small font-semibold text-fg-inverse">
              Darsga o‘tish
            </Link>
          }
        />
      ) : (
        <>
          <Podium top={top} />
          {rest.length > 0 && (
            <Card padded={false} className="overflow-hidden">
              <ol className="divide-y divide-line">
                {rest.map((e) => (
                  <li key={`${e.rank}-${e.name}-${e.xp}`} className={cn("flex items-center gap-3 px-4 py-3", e.isMe && "bg-brand-50")} aria-current={e.isMe ? "true" : undefined}>
                    <span className="w-7 text-center text-small font-semibold tabular-nums text-fg-muted">{e.rank}</span>
                    <Avatar name={e.initials.split("").join(" ")} size={36} />
                    <Name e={e} className="min-w-0 flex-1 text-small font-semibold" />
                    <span className="text-small font-semibold tabular-nums">{fmt(e.xp)} XP</span>
                  </li>
                ))}
              </ol>
            </Card>
          )}
          <p className="mt-3 text-center text-caption text-fg-muted">Jami {fmt(v.participants)} ishtirokchi</p>
        </>
      )}

      {/* O'z o'rni — har doim ko'rinadi (ro'yxatda bo'lmasa ham) */}
      <div className="sticky bottom-[calc(84px+env(safe-area-inset-bottom))] mt-6 lg:bottom-4" data-testid="my-rank">
        <div className="flex items-center gap-3 rounded-card bg-fg px-4 py-3 text-fg-inverse shadow-raised">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-300 text-small font-bold text-fg">{v.me.rank ?? "—"}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-small font-semibold">
              {v.me.rank ? `Siz: ${v.me.rank}-o‘rin` : "Siz hali reytingda yo‘qsiz"}
            </span>
            <span className="block text-caption opacity-75">
              {v.me.rank ? (meInList ? "Shu zaylda davom eting!" : "Top-50 ga kirish uchun XP to‘plang") : "Bitta dars tugating — reytingga kirasiz"}
            </span>
          </span>
          <span className="shrink-0 text-small font-semibold tabular-nums">{fmt(v.me.xp)} XP</span>
        </div>
      </div>
    </div>
  );
}
