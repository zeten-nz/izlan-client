import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui-v2";
import { LeaderboardPage } from "@/features/compete/LeaderboardPage";

export const metadata: Metadata = { title: "Reyting", robots: { index: false } };

export default function Page({ searchParams }: { searchParams: Promise<{ davr?: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[720px] space-y-4 px-4 py-5" aria-busy="true" aria-label="Yuklanmoqda">
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-9 w-48 rounded-full" />
          <Skeleton className="h-48 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      }
    >
      <LeaderboardPage searchParams={searchParams} />
    </Suspense>
  );
}
