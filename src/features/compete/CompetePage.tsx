import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import { Badge, Button, Card, ProgressBar, PromoCard } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import { apiGet } from "@/server/api";
import { TopStudents } from "./TopStudents";
import type { LeaderboardView } from "./types";

type Me = {
  wallet: { xpBalance: number; totalXpEarned: number; izlBalance: number };
  xp: { level: { level: number; title: string; progressPct: number; xpToNext: number; isMax: boolean } };
};

const Art = ({ icon, cls }: { icon: "compete" | "contest" | "rewards"; cls: string }) => (
  <span className={`mb-[-14px] mr-[-10px] grid size-28 place-items-center rounded-full bg-white/70 ${cls}`}>
    <Icon name={icon} size={56} />
  </span>
);

/**
 * Musobaqa bo'limi (Ziyoly "Musobaqa" tabi tuzilmasi): daraja, haftalik reyting (Qism 5, /leaderboard), mukofotlar.
 * Vaqtli musobaqalar hali yo'q (server jadvali kerak) — "Tez kunda" belgisi bilan, havolasiz.
 */
export async function CompetePage() {
  const [me, board] = await Promise.all([apiGet<Me>("/profile/me"), apiGet<LeaderboardView>("/leaderboard?scope=week")]);
  const lv = me.xp.level;

  return (
    <div className="mx-auto max-w-[720px] px-4 py-5 sm:px-6 lg:py-8">
      <h1 className="text-display">Musobaqa</h1>
      <p className="mt-1 text-body text-fg-muted">Har kuni faol bo‘ling va yuqoriga ko‘tariling.</p>

      <Card className="mt-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-caption font-semibold uppercase tracking-wide text-fg-muted">Darajangiz</p>
            <p className="text-h2">
              {lv.level}. {lv.title}
            </p>
          </div>
          <Badge tone="accent" icon="xp">
            {me.wallet.totalXpEarned} XP
          </Badge>
        </div>
        <ProgressBar value={lv.progressPct} label="Keyingi darajagacha" className="mt-3" tone="accent" />
        <p className="mt-2 text-small text-fg-muted">{lv.isMax ? "Eng yuqori daraja!" : `Keyingi darajagacha ${lv.xpToNext} XP`}</p>
      </Card>

      <div className="mt-6 space-y-4">
        <TopStudents board={board} title="Haftalik reyting" />
        <PromoCard
          tint="sky"
          eyebrow={<Badge tone="accent">Tez kunda</Badge>}
          title="Musobaqalar"
          text="Belgilangan vaqtda test yeching va boshqalar bilan bellashing."
          art={<Art icon="contest" cls="text-ink-sky" />}
        />
        <PromoCard
          tint="sun"
          title="Mukofotlar va do‘kon"
          text="XP va IZL tangalaringizga avatar ramkalari, nishonlar va boshqa sovg‘alar."
          action={
            <Button asChild>
              <Link href={`${ROUTES.student}/rewards`}>Ochish</Link>
            </Button>
          }
          art={<Art icon="rewards" cls="text-ink-sun" />}
        />
      </div>
    </div>
  );
}
