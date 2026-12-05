import Link from "next/link";
import { Spot } from "@/components/illustrations/Spot";
import { Badge, Button, Card, ProgressBar, PromoCard } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import { getTranslations } from "next-intl/server";
import { apiGet } from "@/server/api";
import { TopStudents } from "./TopStudents";
import type { LeaderboardView } from "./types";

type Me = {
  wallet: { xpBalance: number; totalXpEarned: number; izlBalance: number };
  xp: { level: { level: number; title: string; progressPct: number; xpToNext: number; isMax: boolean } };
};

/**
 * Musobaqa bo'limi (Ziyoly "Musobaqa" tabi tuzilmasi): daraja, haftalik reyting (Qism 5, /leaderboard), mukofotlar.
 * Vaqtli musobaqalar hali yo'q (server jadvali kerak) — "Tez kunda" belgisi bilan, havolasiz.
 */
export async function CompetePage() {
  const [me, board] = await Promise.all([apiGet<Me>("/profile/me"), apiGet<LeaderboardView>("/leaderboard?scope=week")]);
  const lv = me.xp.level;
  const t = await getTranslations("compete");

  return (
    <div className="mx-auto max-w-[720px] px-4 py-5 sm:px-6 lg:py-8">
      <h1 className="text-display">{t("title")}</h1>
      <p className="mt-1 text-body text-fg-muted">{t("lead")}</p>

      <Card className="mt-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-caption font-semibold uppercase tracking-wide text-fg-muted">{t("yourLevel")}</p>
            <p className="text-h2">
              {lv.level}. {lv.title}
            </p>
          </div>
          <Badge tone="accent" icon="xp">
            {me.wallet.totalXpEarned} XP
          </Badge>
        </div>
        <ProgressBar value={lv.progressPct} label={t("toNext")} className="mt-3" tone="accent" />
        <p className="mt-2 text-small text-fg-muted">{lv.isMax ? t("maxLevel") : t("toNextXp", { n: lv.xpToNext })}</p>
      </Card>

      <div className="mt-6 space-y-4">
        <TopStudents board={board} title={t("weekly")} />
        <PromoCard
          tint="sky"
          eyebrow={<Badge tone="accent">{t("soon")}</Badge>}
          title={t("contests")}
          text={t("contestsText")}
          art={<Spot name="contest" size={136} className="-mb-3 -mr-3" />}
        />
        <PromoCard
          tint="sun"
          title={t("rewards")}
          text={t("rewardsText")}
          action={
            <Button asChild>
              <Link href={`${ROUTES.student}/rewards`}>{t("open")}</Link>
            </Button>
          }
          art={<Spot name="rewards" size={136} className="-mb-3 -mr-3" />}
        />
      </div>
    </div>
  );
}
