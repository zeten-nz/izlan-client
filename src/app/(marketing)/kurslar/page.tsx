import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { UI_V2 } from "@/config/flags";
import { GuestLearn } from "@/features/guest/GuestPages";
import { GuestHomeSkeleton } from "@/features/guest/GuestSkeleton";

export const metadata: Metadata = {
  title: "Kurslar va darajalar",
  description: "Ingliz tili A1–C2: darajalar, mavzular va darslar. Darajangizni bepul test bilan aniqlang.",
  alternates: { canonical: "/kurslar" },
};

async function Content({ searchParams }: { searchParams: Promise<{ yonalish?: string; daraja?: string }> }) {
  const { yonalish, daraja } = await searchParams;
  return <GuestLearn slug={yonalish} daraja={daraja} />;
}

/** Mehmon "O'rganish" (Qism 7.2). Kirgan foydalanuvchini proxy /student/directions ga yuboradi. */
export default function Page({ searchParams }: { searchParams: Promise<{ yonalish?: string; daraja?: string }> }) {
  if (!UI_V2) notFound();
  return (
    <Suspense fallback={<GuestHomeSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
