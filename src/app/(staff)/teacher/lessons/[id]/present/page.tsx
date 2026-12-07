import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LoadingText } from "@/features/staff/ui";
import { PresentRunner, type PresentData } from "@/features/lessons/player/PresentRunner";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.teacher");
  return { title: t("meta.present"), robots: { index: false } };
}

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
    <Suspense fallback={<LoadingText />}>
      <Present params={params} searchParams={searchParams} />
    </Suspense>
  );
}
