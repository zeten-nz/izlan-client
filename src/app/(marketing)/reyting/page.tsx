import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { UI_V2 } from "@/config/flags";
import { GuestBoard } from "@/features/guest/GuestPages";
import { GuestHomeSkeleton } from "@/features/guest/GuestSkeleton";

export const metadata: Metadata = {
  title: "Reyting",
  description: "Izlan o‘quvchilarining haftalik va umumiy reytingi.",
  alternates: { canonical: "/reyting" },
};

async function Content({ searchParams }: { searchParams: Promise<{ davr?: string }> }) {
  const { davr } = await searchParams;
  return <GuestBoard davr={davr} />;
}

/** Mehmon "Musobaqa" (Qism 7.2): top-10, maxfiylik qoidasi bilan. */
export default function Page({ searchParams }: { searchParams: Promise<{ davr?: string }> }) {
  if (!UI_V2) notFound();
  return (
    <Suspense fallback={<GuestHomeSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
