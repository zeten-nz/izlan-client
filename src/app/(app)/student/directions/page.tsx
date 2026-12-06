import type { Metadata } from "next";
import { Suspense } from "react";
import { LearnSkeleton } from "@/features/learn-v2/LearnSkeleton";
import { LearnV2 } from "@/features/learn-v2/LearnV2";

export const metadata: Metadata = { title: "Yo'nalishlar", robots: { index: false } };

export default function Page({ searchParams }: { searchParams: Promise<{ yonalish?: string; daraja?: string }> }) {
  return (
    <Suspense fallback={<LearnSkeleton />}>
      <LearnV2 searchParams={searchParams} />
    </Suspense>
  );
}
