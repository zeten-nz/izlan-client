import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import type { LanguageCfg } from "@/features/grammar-admin/gapi";
import { NewRuleForm } from "@/features/grammar-admin/NewRuleForm";
import { GrammarLoading } from "@/features/grammar-admin/RulePage";
import { PageHeader, StaffPage } from "@/features/staff/ui";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.grammar");
  return { title: t("newRule"), robots: { index: false } };
}

async function New() {
  await requireRole("TEACHER");
  const t = await getTranslations("staff.grammar");
  const languages = await apiGet<LanguageCfg[]>("/staff/grammar/languages");
  return (
    <StaffPage>
      <PageHeader back={{ href: "/teacher/grammar", label: t("rules") }} title={t("newRule")} description={t("newDesc")} />
      <NewRuleForm languages={languages} base="/teacher/grammar" />
    </StaffPage>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<GrammarLoading />}>
      <New />
    </Suspense>
  );
}
