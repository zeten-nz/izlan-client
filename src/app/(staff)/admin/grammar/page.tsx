import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui-v2";
import { categoryTitles, type LanguageCfg, type RuleRow } from "@/features/grammar-admin/gapi";
import { GrammarLoading } from "@/features/grammar-admin/RulePage";
import { RuleList } from "@/features/grammar-admin/RuleList";
import { PageHeader, StaffPage } from "@/features/staff/ui";
import { cn } from "@/lib/cn";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.grammar");
  return { title: t("admin.metaTitle"), robots: { index: false } };
}

async function Dashboard() {
  await requireRole("ADMIN");
  const t = await getTranslations("staff.grammar");
  const [rules, languages] = await Promise.all([
    apiGet<RuleRow[]>("/staff/grammar/manage/rules"),
    apiGet<LanguageCfg[]>("/staff/grammar/languages"),
  ]);
  const c = { total: rules.length, inReview: 0, draft: 0, approved: 0, changes: 0, hidden: 0 };
  for (const r of rules) {
    const s = r.revisions[0]?.status;
    if (s === "IN_REVIEW") c.inReview++;
    if (s === "DRAFT") c.draft++;
    if (s === "APPROVED") c.approved++;
    if (s === "CHANGES_REQUESTED") c.changes++;
    if (r.hidden) c.hidden++;
  }
  // Ranglar ro'yxatdagi holat nishonlari bilan bir xil (STATUS_TONE)
  const stats: [string, number, string][] = [
    [t("admin.total"), c.total, ""],
    [t("status.IN_REVIEW"), c.inReview, "text-ink-sky"],
    [t("status.DRAFT"), c.draft, ""],
    [t("status.CHANGES_REQUESTED"), c.changes, "text-ink-rose"],
    [t("status.APPROVED"), c.approved, "text-ink-mint"],
    [t("admin.hidden"), c.hidden, ""],
  ];
  return (
    <StaffPage>
      <PageHeader
        title={t("admin.title")}
        description={t("admin.description")}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/admin/grammar/releases">{t("releasesBtn")}</Link>
            </Button>
            <Button asChild>
              <Link href="/admin/grammar/new">
                <Icon name="plus" size={20} />
                {t("newRule")}
              </Link>
            </Button>
          </>
        }
      />
      <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" data-testid="grammar-stats">
        {stats.map(([k, n, tone]) => (
          <div key={k} className="rounded-card bg-surface p-3 shadow-card ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:ring-0">
            <dt className="text-small font-semibold text-fg-muted max:text-fg">{k}</dt>
            <dd className={cn("mt-0.5 text-h1 font-bold tabular-nums", n > 0 && tone)}>{n}</dd>
          </div>
        ))}
      </dl>
      <RuleList rules={rules} base="/admin/grammar" role="ADMIN" categories={categoryTitles(languages)} />
    </StaffPage>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<GrammarLoading />}>
      <Dashboard />
    </Suspense>
  );
}
