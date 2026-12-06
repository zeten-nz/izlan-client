import type { Metadata } from "next";
import { Suspense } from "react";
import type { LanguageCfg } from "@/features/grammar-admin/gapi";
import { NewRuleForm } from "@/features/grammar-admin/NewRuleForm";
import { GrammarLoading } from "@/features/grammar-admin/RulePage";
import { PageHeader, StaffPage } from "@/features/staff/ui";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Yangi qoida", robots: { index: false } };

async function New() {
  await requireRole("TEACHER");
  const languages = await apiGet<LanguageCfg[]>("/staff/grammar/languages");
  return (
    <StaffPage>
      <PageHeader back={{ href: "/teacher/grammar", label: "Qoidalar" }} title="Yangi qoida" description="Sarlavha va kategoriyani kiriting — keyin muharrirda to'ldirasiz." />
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
