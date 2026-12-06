import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { CosmeticsManager } from "@/features/profile/CosmeticsManager";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.admin.cosmetics");
  return { title: t("metaTitle"), robots: { index: false } };
}

async function Cosmetics() {
  await requireRole("ADMIN");
  const t = await getTranslations("staff.admin.cosmetics");
  return (
    <StaffPage>
      <PageHeader title={t("title")} description={t("description")} />
      <CosmeticsManager />
    </StaffPage>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <Cosmetics />
    </Suspense>
  );
}
