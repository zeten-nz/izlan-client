import type { Metadata } from "next";
import { Suspense } from "react";
import { PremiumV2 } from "@/features/billing-v2/PremiumV2";
import type { CoursesView, WalletView } from "@/features/billing/types";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Premium", robots: { index: false } };

type Search = Promise<{ buy?: string }>;

async function BalanceContent({ searchParams }: { searchParams: Search }) {
  await requireRole("STUDENT");
  const [{ buy }, wallet, courses] = await Promise.all([searchParams, apiGet<WalletView>("/wallet"), apiGet<CoursesView>("/courses")]);
  return <PremiumV2 wallet={wallet} courses={courses} buyId={buy} />;
}

export default function BalancePage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<div className="grid min-h-[60vh] place-items-center text-small text-fg-muted">Yuklanmoqda...</div>}>
      <BalanceContent searchParams={searchParams} />
    </Suspense>
  );
}
