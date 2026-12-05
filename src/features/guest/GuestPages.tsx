import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import { Avatar, Badge, Button, Card, EmptyState, PromoCard, SectionHeader } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import { GUEST_ROUTES as G } from "@/features/student/shell-v2/nav";
import { cn } from "@/lib/cn";
import { publicGet } from "@/server/api";
import { GatedRow, GuestHomeEffects, SavedResultOr } from "./GuestClient";
import type { PublicBoard, PublicDirection } from "./types";

/**
 * Mehmon rejimi sahifalari (docs/izlan-2.0/08-QISM-7): landing o'rniga ilovaning o'zi.
 * Ma'lumot — ochiq endpointlar (/public/*); server ishlamasa bo'limlar bo'sh holatga tushadi, sahifa yiqilmaydi.
 */

const fmt = (n: number) => n.toLocaleString("uz-UZ").replace(/,/g, " ");
const MEDAL = ["bg-warning text-white", "bg-[#C0C7D2] text-fg", "bg-[#D9A37A] text-white"];

const testHref = (dirs: PublicDirection[]) => {
  const d = dirs.find((x) => x.placementReady);
  return d ? `${G.test}?yonalish=${encodeURIComponent(d.slug)}` : G.test;
};

const price = (d: PublicDirection) => (d.monthlyPriceUzs ? `Bepul boshlash · Premium ${fmt(d.monthlyPriceUzs)} so‘m/oy` : "Bepul");

function BoardList({ board, limit }: { board: PublicBoard; limit: number }) {
  const top = board.entries.slice(0, limit);
  if (top.length === 0) return <p className="mt-2 text-small text-fg">Shu hafta hali hech kim XP to‘plamadi — birinchi bo‘ling!</p>;
  return (
    <ol className="mt-3 space-y-2">
      {top.map((e, i) => (
        <li key={`${e.rank}-${e.name}`} className="flex items-center gap-3 rounded-[14px] bg-white/70 px-3 py-2">
          <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-caption font-bold", MEDAL[i] ?? "bg-surface-2 text-fg-muted")}>{e.rank}</span>
          <Avatar name={e.initials.split("").join(" ")} size={32} />
          <span className="min-w-0 flex-1 truncate text-small font-semibold">{e.name}</span>
          <span className="text-small font-semibold tabular-nums">{fmt(e.xp)} XP</span>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ Asosiy ("/") */

export async function GuestHome() {
  const [catalog, board] = await Promise.all([publicGet<PublicDirection[]>("/public/catalog"), publicGet<PublicBoard>("/public/leaderboard?scope=week")]);
  const dirs = catalog ?? [];
  return (
    <div className="mx-auto max-w-[720px] space-y-6 overflow-x-clip px-4 py-5 sm:px-6 lg:py-8" data-testid="guest-home">
      <GuestHomeEffects />
      <SavedResultOr
        fallback={
          <section className="relative overflow-hidden rounded-card bg-brand-300 p-5 sm:p-7">
            <Badge tone="neutral" icon="test" className="bg-white/70">
              Bepul · 5–10 daqiqa
            </Badge>
            <h1 className="mt-3 max-w-[16ch] text-display">Ingliz tilini o‘z darajangizdan boshlang</h1>
            <p className="mt-2 max-w-md text-body text-fg/80">Qisqa test darajangizni aniqlaydi — keyin har kuni 10 daqiqalik darslar, mashqlar va reyting.</p>
            <div className="mt-5 grid gap-2 sm:flex">
              <Link
                href={testHref(dirs)}
                className="inline-flex h-14 items-center justify-center gap-2 rounded-btn bg-fg px-6 text-body font-semibold text-fg-inverse transition-transform active:scale-[0.98]"
                data-testid="guest-start-test"
              >
                Daraja testini boshlash
                <Icon name="arrow-right" size={20} />
              </Link>
              <Link href={G.learn} className="inline-flex h-14 items-center justify-center rounded-btn bg-white/70 px-6 text-body font-semibold">
                Kurslarni ko‘rish
              </Link>
            </div>
            <Icon name="learn" size={120} className="pointer-events-none absolute -right-5 -top-5 hidden text-fg/10 sm:block" />
          </section>
        }
      />

      <ol className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="Qanday ishlaydi">
        {[
          { icon: "test" as const, t: "Test", d: "Darajangizni aniqlaymiz" },
          { icon: "lesson" as const, t: "Darslar", d: "Mavzuma-mavzu, qisqa" },
          { icon: "compete" as const, t: "Reyting", d: "XP va haftalik bellashuv" },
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
          <SectionHeader title={<span id="yon-h">Yo‘nalishlar</span>} />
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
              Hafta yetakchilari
            </h2>
            <Link href={G.compete} className="inline-flex items-center gap-0.5 text-small font-semibold text-ink-mint">
              Barchasi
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
          text="Barcha darslar, cheklovsiz mashq va keyingi darajalar."
          action={
            <Button asChild size="sm">
              <Link href={`${G.about}#narxlar`}>Narxlar</Link>
            </Button>
          }
        />
        <PromoCard
          tint="sun"
          className="w-[86%] shrink-0 snap-start sm:w-[calc(50%-6px)]"
          title="Ustozlar uchun"
          text="Sinf oching, darslarni ulashing va o‘quvchilar natijasini kuzating."
          action={
            <Button asChild size="sm">
              <Link href={`${G.about}#ustozlar`}>Batafsil</Link>
            </Button>
          }
        />
      </div>

      <GuestFooter />
    </div>
  );
}

function GuestFooter() {
  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-2 text-caption text-fg-muted">
      <Link href={G.about} className="hover:text-fg">
        Izlan haqida
      </Link>
      <Link href="/oferta" className="hover:text-fg">
        Oferta
      </Link>
      <Link href="/maxfiylik" className="hover:text-fg">
        Maxfiylik
      </Link>
    </footer>
  );
}

/* ------------------------------------------------------------------ O'rganish ("/kurslar") */

export async function GuestLearn({ slug, daraja }: { slug?: string; daraja?: string }) {
  const dirs = (await publicGet<PublicDirection[]>("/public/catalog")) ?? [];
  const d = dirs.find((x) => x.slug === slug) ?? dirs[0];
  if (!d) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-10">
        <EmptyState icon="learn" title="Kurslar tayyorlanmoqda" text="Tez orada shu yerda paydo bo‘ladi." />
      </div>
    );
  }
  const level = d.levels.find((l) => l.code === daraja) ?? d.levels[0];
  const q = (lv: string) => `${G.learn}?yonalish=${encodeURIComponent(d.slug)}&daraja=${encodeURIComponent(lv)}`;

  return (
    <div className="mx-auto max-w-[720px] space-y-6 px-4 py-5 sm:px-6 lg:py-8" data-testid="guest-learn">
      <div>
        <h1 className="text-display">O‘rganish</h1>
        <p className="mt-1 text-body text-fg-muted">Kurslar, darajalar va mavzular. Darslarni ochish uchun bepul hisob kerak.</p>
      </div>

      {dirs.length > 1 && (
        <nav aria-label="Yo‘nalish" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {dirs.map((x) => (
            <Link
              key={x.id}
              href={`${G.learn}?yonalish=${encodeURIComponent(x.slug)}`}
              aria-current={x.id === d.id ? "page" : undefined}
              className={cn("inline-flex h-10 shrink-0 items-center rounded-full px-4 text-small font-semibold", x.id === d.id ? "bg-fg text-fg-inverse" : "bg-surface ring-1 ring-inset ring-line")}
            >
              {x.title}
            </Link>
          ))}
        </nav>
      )}

      {d.placementReady && (
        <section className="flex flex-col gap-4 rounded-card bg-tint-sky p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <h2 className="text-h2 text-ink-sky">Qaysi darajadan boshlash kerak?</h2>
            <p className="mt-1 text-small text-fg">Darajangizni bilmasangiz — 5–10 daqiqalik test aniqlab beradi.</p>
          </div>
          <Button asChild size="lg">
            <Link href={`${G.test}?yonalish=${encodeURIComponent(d.slug)}`}>Testni boshlash</Link>
          </Button>
        </section>
      )}

      <nav aria-label="Daraja" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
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
            <Badge tone="neutral">{level.topics.length} mavzu</Badge>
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
              {level.topics.map((t) => (
                <li key={t.id}>
                  <GatedRow
                    source="topic"
                    reason={`«${t.title}» mavzusi darslari va mashqlari hisobingizda ochiladi. Ro‘yxatdan o‘tish bepul.`}
                    title={
                      <>
                        <span className="mr-2 text-fg-muted tabular-nums">{t.ord}.</span>
                        {t.title}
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
  return (
    <div className="mx-auto max-w-[720px] space-y-5 px-4 py-5 sm:px-6 lg:py-8" data-testid="guest-board">
      <div>
        <h1 className="text-display">Reyting</h1>
        <p className="mt-1 text-body text-fg-muted">
          {scope === "week" ? "Shu hafta to‘plangan XP. Har dushanba yangidan boshlanadi." : "Butun vaqt davomida to‘plangan XP."} Profili yopiq o‘quvchilar taxallus bilan
          ko‘rinadi.
        </p>
      </div>
      <nav aria-label="Davr" className="inline-flex rounded-full bg-surface-2 p-1">
        {(
          [
            ["hafta", "Hafta", scope === "week"],
            ["umumiy", "Umumiy", scope === "all"],
          ] as const
        ).map(([qv, label, on]) => (
          <Link
            key={qv}
            href={`${G.compete}?davr=${qv}`}
            aria-current={on ? "page" : undefined}
            className={cn("inline-flex h-9 items-center rounded-full px-5 text-small font-semibold transition-colors", on ? "bg-surface text-fg shadow-card" : "text-fg-muted")}
          >
            {label}
          </Link>
        ))}
      </nav>
      <section className="rounded-card bg-tint-mint p-5 sm:p-6">
        <h2 className="text-h2 text-ink-mint">Top-10</h2>
        {board ? <BoardList board={board} limit={10} /> : <p className="mt-2 text-small">Reyting vaqtincha mavjud emas.</p>}
        {board && board.participants > 0 && <p className="mt-3 text-caption text-fg-muted">Jami {fmt(board.participants)} ishtirokchi</p>}
      </section>
      <section className="flex flex-col gap-3 rounded-card bg-fg p-5 text-fg-inverse sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h2 className="text-h3">Siz ham reytingga kiring</h2>
          <p className="mt-1 text-small opacity-80">Har bir dars va mashq uchun XP olasiz. Hafta yetakchilari mukofot oladi.</p>
        </div>
        <Link href={ROUTES.register} className="inline-flex h-12 items-center justify-center rounded-btn bg-brand-300 px-5 text-body font-semibold text-fg">
          Bepul boshlash
        </Link>
      </section>
    </div>
  );
}
