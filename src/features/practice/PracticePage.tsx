import Link from "next/link";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Badge, Card, ProgressRing } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import type { NotebookSummary } from "@/features/notebook/types";
import type { ProgressSummary } from "@/features/student/types";
import { cn } from "@/lib/cn";
import { getTranslations } from "next-intl/server";
import { apiGet } from "@/server/api";

const S = ROUTES.student;

function Action({
  href,
  icon,
  tint,
  title,
  text,
  count,
}: {
  href: string;
  icon: IconName;
  tint: string;
  title: string;
  text: string;
  count?: number;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 transition-[transform,box-shadow] hover:shadow-raised active:scale-[0.99]"
    >
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-[14px]", tint)}>
        <Icon name={icon} size={26} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-h3">{title}</span>
          {count !== undefined && count > 0 && <Badge tone="brand">{count}</Badge>}
        </span>
        <span className="mt-0.5 block text-small text-fg-muted">{text}</span>
      </span>
      <Icon name="chevron-right" size={20} className="text-fg-subtle" />
    </Link>
  );
}

/**
 * Mashq — pastki menyuning markaziy tugmasi: bugun qiladigan ishlar bir joyda (davom ettirish, xatolar, lug'at).
 * Qism 2 minimal versiyasi: mavjud bo'limlarga yo'naltiradi; aqlli kunlik mashq (aralash takrorlash) — keyingi qismlarda.
 */
export async function PracticePage() {
  const [summary, progress] = await Promise.all([apiGet<NotebookSummary>("/notebook/summary"), apiGet<ProgressSummary>("/learning/progress")]);
  const active7 = progress.activity.activeDays7;
  const streak = progress.activity.streak;
  const t = await getTranslations("practice");

  return (
    <div className="mx-auto max-w-[720px] px-4 py-5 sm:px-6 lg:py-8">
      <h1 className="text-display">{t("title")}</h1>
      <p className="mt-1 text-body text-fg-muted">{t("lead")}</p>

      <Card className="mt-5 flex items-center gap-4">
        <ProgressRing value={(active7 / 7) * 100} label={t("activeDays", { n: active7 })} size={72}>
          {active7}/7
        </ProgressRing>
        <div className="min-w-0">
          <p className="text-h3">{streak > 0 ? t("streak", { n: streak }) : t("startStreak")}</p>
          <p className="mt-0.5 text-small text-fg-muted">{t("practiced", { n: active7 })}</p>
        </div>
      </Card>

      <div className="mt-6 space-y-3">
        <Action href={`${S}/directions`} icon="lesson" tint="bg-brand-100 text-brand-800" title={t("resume")} text={t("resumeText")} />
        <Action
          href={`${S}/notebook?bolim=xatolar`}
          icon="goal"
          tint="bg-tint-rose text-ink-rose"
          title={t("mistakes")}
          text={summary.mistakes > 0 ? t("mistakesText") : t("noMistakes")}
          count={summary.mistakes}
        />
        <Action
          href={`${S}/notebook?bolim=lugat`}
          icon="notebook"
          tint="bg-tint-sky text-ink-sky"
          title={t("vocab")}
          text={summary.vocabulary > 0 ? t("vocabText") : t("vocabEmpty")}
          count={summary.vocabulary}
        />
        <Action href={ROUTES.grammar} icon="grammar" tint="bg-tint-sun text-ink-sun" title={t("grammar")} text={t("grammarText")} />
      </div>
    </div>
  );
}
