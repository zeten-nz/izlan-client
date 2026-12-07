import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { IncomesManager } from "@/features/staff/IncomesManager";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.admin.incomes");
  return { title: t("metaTitle"), robots: { index: false } };
}

async function Incomes() {
  await requireRole("ADMIN");
  const t = await getTranslations("staff.admin.incomes");
  return (
    <StaffPage>
      <PageHeader
        title={t("title")}
        description={t("description")}
      />
      <IncomesManager />
    </StaffPage>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <Incomes />
    </Suspense>
  );
}
