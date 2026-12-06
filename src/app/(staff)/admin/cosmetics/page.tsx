import type { Metadata } from "next";
import { Suspense } from "react";
import { CosmeticsManager } from "@/features/profile/CosmeticsManager";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Admin: bezaklar", robots: { index: false } };

async function Cosmetics() {
  await requireRole("ADMIN");
  return (
    <StaffPage>
      <PageHeader title="Bezaklar katalogi" description="Ramka, banner, effekt va unvonlar. Bezak o'chirilmaydi: to'xtatilsa ham egalarida qoladi." />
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
