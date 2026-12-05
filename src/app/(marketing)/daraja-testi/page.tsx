import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { UI_V2 } from "@/config/flags";
import { GuestPlacement } from "@/features/guest/GuestPlacement";
import type { PublicDirection } from "@/features/guest/types";
import { publicGet } from "@/server/api";

export const metadata: Metadata = {
  title: "Bepul daraja testi",
  description: "Ingliz tili darajangizni 5–10 daqiqada ro‘yxatsiz aniqlang (A1–C2).",
  alternates: { canonical: "/daraja-testi" },
};

async function Content({ searchParams }: { searchParams: Promise<{ yonalish?: string }> }) {
  const [{ yonalish }, catalog] = await Promise.all([searchParams, publicGet<PublicDirection[]>("/public/catalog")]);
  return <GuestPlacement directions={(catalog ?? []).filter((d) => d.placementReady)} initialSlug={yonalish} />;
}

/** Mehmon daraja testi (Qism 7.3) — fokus rejimi (qobiq menyusiz). */
export default function Page({ searchParams }: { searchParams: Promise<{ yonalish?: string }> }) {
  if (!UI_V2) notFound();
  return (
    <Suspense fallback={<p className="mx-auto max-w-[640px] px-4 py-12 text-small text-fg-muted">Test yuklanmoqda…</p>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
