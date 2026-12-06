import type { Metadata } from "next";
import { Suspense } from "react";
import { PresentRunner, type PresentData } from "@/features/lessons/player/PresentRunner";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Sinfda ko'rsatish", robots: { index: false } };

type Params = Promise<{ id: string }>;
type Search = Promise<{ source?: string }>;

async function Present({ params, searchParams }: { params: Params; searchParams: Search }) {
  await requireRole(["TEACHER", "ADMIN"]);
  const [{ id }, { source }] = await Promise.all([params, searchParams]);
  const q = source === "draft" ? "?source=draft" : "";
  const data = await apiGet<PresentData>(`/staff/lessons/${id}/present${q}`);
  return <PresentRunner key={`${data.id}:${data.source}`} data={data} />;
}

export default function PresentPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <Suspense fallback={<div className="grid min-h-[60vh] place-items-center text-small text-fg-muted">Yuklanmoqda…</div>}>
      <Present params={params} searchParams={searchParams} />
    </Suspense>
  );
}
