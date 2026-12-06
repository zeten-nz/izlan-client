import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogManager } from "@/features/staff/CatalogManager";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Admin: ta'lim tuzilmasi", robots: { index: false } };

async function Catalog() {
  await requireRole("ADMIN");
  return (
    <StaffPage wide>
      <PageHeader
        title="Ta'lim tuzilmasi"
        description="Yo'nalish → Daraja → Mavzu. Qo'shganingiz ustozlarning dars yaratish oynasida darrov ko'rinadi. O'quvchi izi bor element o'chirilmaydi va tartibi o'zgarmaydi."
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
