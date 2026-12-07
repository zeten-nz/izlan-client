import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AchievementsAdmin } from "@/features/profile/AchievementsAdmin";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.admin.achievements");
  return { title: t("metaTitle"), robots: { index: false } };
}

async function Achievements() {
  await requireRole("ADMIN");
  const t = await getTranslations("staff.admin.achievements");
  return (
    <StaffPage>
      <PageHeader title={t("title")} description={t("description")} />
      <AchievementsAdmin />
    </StaffPage>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <Achievements />
    </Suspense>
  );
}
