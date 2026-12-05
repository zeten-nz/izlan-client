import { Icon, type IconName } from "@/components/icons/Icon";
import { Avatar, Badge, Card, ListGroup, ListItem, ProgressBar, SectionHeader } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import type { NotebookSummary } from "@/features/notebook/types";
import type { AchievementsData } from "@/features/profile/AchievementsPanel";
import { BadgeArt } from "@/features/profile/badges";
import type { MyProfile } from "@/features/profile/types";
import { LogoutItem } from "@/features/student/shell-v2/MoreMenu";
import type { ProgressSummary } from "@/features/student/types";
import { cn } from "@/lib/cn";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";
import { EditProfile } from "./EditProfile";

const S = ROUTES.student;
const WD = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];

function Stat({ icon, tint, value, label }: { icon: IconName; tint: string; value: string | number; label: string }) {
  return (
    <div className="rounded-card bg-surface p-3 shadow-card ring-1 ring-inset ring-line/70 sm:p-4">
      <span className={cn("grid size-9 place-items-center rounded-chip", tint)}>
        <Icon name={icon} size={20} />
      </span>
      <p className="mt-2 text-h2 tabular-nums">{value}</p>
      <p className="text-caption text-fg-muted">{label}</p>
    </div>
  );
}

/** Oxirgi 7 kun faolligi — ustun-diagramma (hodisalar soni). Bugungi kun ajratiladi. */
function WeekChart({ days }: { days: ProgressSummary["activity"]["days"] }) {
  const week = days.slice(-7);
  const max = Math.max(1, ...week.map((d) => d.events));
  return (
    <div className="mt-4 grid h-36 grid-cols-7 items-end gap-2" role="img" aria-label={`Oxirgi 7 kun: ${week.map((d) => d.events).join(", ")} ta mashg‘ulot`}>
      {week.map((d, i) => {
        const today = i === week.length - 1;
        const h = d.events ? Math.max(12, (d.events / max) * 100) : 4;
        return (
          <div key={d.date} className="flex h-full flex-col items-center justify-end gap-1.5">
            <span className="text-caption tabular-nums text-fg-muted">{d.events || ""}</span>
            <div className={cn("w-full max-w-9 rounded-t-[8px]", d.events ? (today ? "bg-brand-500" : "bg-brand-300") : "bg-surface-2")} style={{ height: `${h}%` }} />
            <span className={cn("text-caption", today ? "font-bold text-fg" : "text-fg-muted")}>{WD[new Date(`${d.date}T12:00:00`).getDay()]}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * "Profilim" — Izlan 2.0 (UI_V2). docs/izlan-2.0/07-QISM-6: avatar, daraja, statistika, haftalik faollik
 * (Jarayon shu yerga), yutuqlar, sozlamalar ro'yxati. Kolleksiya/bezaklar va yutuq vitrinasini tanlash —
 * "Mukofotlar va do'kon" da (eski panel), keyingi bosqichda v2 ga o'tadi.
 */
export async function ProfileV2() {
  await requireRole("STUDENT");
  const [me, achievements, progress, notebook] = await Promise.all([
    apiGet<MyProfile>("/profile/me"),
    apiGet<AchievementsData>("/achievements"),
    apiGet<ProgressSummary>("/learning/progress"),
    apiGet<NotebookSummary>("/notebook/summary"),
  ]);
  const lv = me.xp?.level;
  const earned = achievements.items.filter((a) => a.earned);
  const badges = [...earned, ...achievements.items.filter((a) => !a.earned)].slice(0, 8);
  const name = `${me.firstName} ${me.lastName}`.trim();
  const week = progress.activity.days.slice(-7).reduce((n, d) => n + d.events, 0);

  return (
    <div className="mx-auto max-w-[720px] space-y-6 px-4 py-5 sm:px-6 lg:py-8" data-testid="profile-v2">
      {/* Bosh karta */}
      <section className="rounded-card bg-surface p-5 shadow-card ring-1 ring-inset ring-line/70 sm:p-6">
        <div className="flex items-center gap-4">
          <Avatar name={name || me.username} size={72} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-h1">{name || me.username}</h1>
            <p className="truncate text-small text-fg-muted">@{me.username}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {lv && (
                <Badge tone="accent" icon="xp">
                  {lv.level}-daraja · {lv.title}
                </Badge>
              )}
              <Badge tone={me.privacy.isPublic ? "success" : "neutral"} icon={me.privacy.isPublic ? "check" : "lock"}>
                {me.privacy.isPublic ? "Ommaviy" : "Yopiq profil"}
              </Badge>
            </div>
          </div>
        </div>
        {me.bio && <p className="mt-4 text-body">{me.bio}</p>}
        {lv && (
          <div className="mt-4">
            <ProgressBar value={lv.progressPct} label="Keyingi darajagacha" tone="accent" />
            <p className="mt-1.5 text-caption text-fg-muted">{lv.isMax ? "Eng yuqori daraja!" : `${lv.nextTitle ?? "Keyingi daraja"}gacha ${lv.xpToNext} XP`}</p>
          </div>
        )}
        <EditProfile bio={me.bio} privacy={me.privacy} />
      </section>

      {/* Statistika */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon="streak" tint="bg-tint-peach text-ink-peach" value={progress.activity.streak} label="kunlik seriya" />
        <Stat icon="xp" tint="bg-tint-sky text-ink-sky" value={me.wallet.totalXpEarned} label="jami XP" />
        <Stat icon="lesson" tint="bg-brand-100 text-brand-800" value={progress.totals.lessonsCompleted} label="tugatilgan dars" />
        <Stat icon="notebook" tint="bg-tint-lilac text-ink-lilac" value={notebook.vocabulary} label="saqlangan so‘z" />
      </div>

      {/* Faollik */}
      <Card>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h3">Shu hafta</h2>
          <span className="text-small text-fg-muted">
            {progress.activity.activeDays7}/7 kun · {week} mashg‘ulot
          </span>
        </div>
        {week > 0 ? (
          <WeekChart days={progress.activity.days} />
        ) : (
          <div className="mt-4 flex items-center gap-3 rounded-chip bg-surface-2 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tint-peach text-ink-peach">
              <Icon name="streak" size={20} />
            </span>
            <p className="text-small text-fg-muted">Bu hafta hali mashg‘ulot yo‘q. Bitta dars — seriyangiz boshlanadi.</p>
          </div>
        )}
      </Card>

      {/* Yutuqlar */}
      <section aria-labelledby="yutuq-h">
        <SectionHeader
          title={
            <span id="yutuq-h">
              Yutuqlar <span className="text-body font-normal text-fg-muted">{earned.length}/{achievements.items.length}</span>
            </span>
          }
        />
        <ul className="mt-3 grid grid-cols-4 gap-3">
          {badges.map((b) => (
            <li key={b.slug} className="flex flex-col items-center text-center" title={b.earned ? b.description : b.requirement}>
              <span className={cn("grid size-16 place-items-center rounded-full", b.earned ? "bg-tint-sun" : "bg-surface-2")}>
                <BadgeArt slug={b.slug} locked={!b.earned} className="size-12" />
              </span>
              <span className={cn("mt-1.5 line-clamp-2 text-caption", b.earned ? "font-semibold" : "text-fg-muted")}>{b.name}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Sozlamalar va havolalar */}
      <ListGroup>
        {me.privacy.isPublic && <ListItem href={`/u/${me.username}`} icon="profile" label="Ommaviy profilim" hint="Boshqalar ko‘radigan sahifa" />}
        <ListItem href={`${S}/progress`} icon="stats" label="Batafsil natijalar" hint="Yo‘nalishlar va mavzular bo‘yicha" />
        <ListItem href={`${S}/rewards`} icon="rewards" label="Mukofotlar va do‘kon" hint="Ramkalar, nishonlar, kolleksiya" />
        <ListItem href={`${S}/balance`} icon="premium" label="Premium va balans" />
        <LogoutItem />
      </ListGroup>
    </div>
  );
}
