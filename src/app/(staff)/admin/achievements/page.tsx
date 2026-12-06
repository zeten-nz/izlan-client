import type { Metadata } from "next";
import { Suspense } from "react";
import { AchievementsAdmin } from "@/features/profile/AchievementsAdmin";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Admin: yutuqlar", robots: { index: false } };

async function Achievements() {
  await requireRole("ADMIN");
  return (
    <StaffPage>
      <PageHeader title="Yutuqlar" description="Nishonlar faqat haqiqiy o'quv natijalari uchun beriladi. XP, IZL yoki bezak bermaydi." />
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
