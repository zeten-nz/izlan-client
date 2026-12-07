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
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.grammar");
  return { title: t("teacher.metaTitle"), robots: { index: false } };
}

async function TeacherGrammar() {
  await requireRole("TEACHER");
  const t = await getTranslations("staff.grammar");
  const [rules, languages] = await Promise.all([
    apiGet<RuleRow[]>("/staff/grammar/manage/rules"),
    apiGet<LanguageCfg[]>("/staff/grammar/languages"),
  ]);
  return (
    <StaffPage>
      <PageHeader
        title={t("teacher.title")}
        description={t("teacher.description")}
        actions={
          <Button asChild>
            <Link href="/teacher/grammar/new">
              <Icon name="plus" size={20} />
              {t("newRule")}
            </Link>
          </Button>
        }
      />
      <RuleList rules={rules} base="/teacher/grammar" role="TEACHER" categories={categoryTitles(languages)} />
    </StaffPage>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<GrammarLoading />}>
      <TeacherGrammar />
    </Suspense>
  );
}
