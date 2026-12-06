import type { Metadata } from "next";
import { Suspense } from "react";
import { UI_V2 } from "@/config/flags";
import { LearnSkeleton } from "@/features/learn-v2/LearnSkeleton";
import { LearnV2 } from "@/features/learn-v2/LearnV2";
import { DirectionsPage } from "@/features/student/SimplePages";

export const metadata: Metadata = { title: "Yo'nalishlar", robots: { index: false } };

export default function Page({ searchParams }: { searchParams: Promise<{ yonalish?: string; daraja?: string }> }) {
  if (UI_V2) {
    return (
      <Suspense fallback={<LearnSkeleton />}>
        <LearnV2 searchParams={searchParams} />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={<div className="label grid min-h-[60vh] place-items-center">Yuklanmoqda...</div>}>
      <DirectionsPage />
    </Suspense>
  );
}
