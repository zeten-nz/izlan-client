import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { CatalogManager } from "@/features/staff/CatalogManager";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.admin.catalog");
  return { title: t("metaTitle"), robots: { index: false } };
}

async function Catalog() {
  await requireRole("ADMIN");
  const t = await getTranslations("staff.admin.catalog");
  return (
    <StaffPage wide>
      <PageHeader
        title={t("title")}
        description={t("description")}
      />
      <CatalogManager />
    </StaffPage>
  );
}

export default function CatalogPage() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <Catalog />
    </Suspense>
  );
}
