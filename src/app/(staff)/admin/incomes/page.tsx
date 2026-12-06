import type { Metadata } from "next";
import { Suspense } from "react";
import { IncomesManager } from "@/features/staff/IncomesManager";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Admin: kirimlar", robots: { index: false } };

async function Incomes() {
  await requireRole("ADMIN");
  return (
    <StaffPage>
      <PageHeader
        title="Kirimlar"
        description="Kartaga tushgan pullarni kiriting — summa o'quvchining so'roviga mos kelsa, balansi darhol to'ldiriladi."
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
