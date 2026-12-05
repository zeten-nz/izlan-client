import type { Metadata } from "next";
import { Suspense } from "react";
import { UI_V2 } from "@/config/flags";
import { PlacementV2 } from "@/features/learn-v2/PlacementV2";
import { PlacementRunner } from "@/features/student/components/PlacementRunner";

export const metadata: Metadata = { title: "Daraja testi", robots: { index: false } };

async function Runner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return UI_V2 ? <PlacementV2 id={id} /> : <PlacementRunner id={id} />;
}

export default function TestPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="label grid min-h-[60vh] place-items-center">Yuklanmoqda...</div>}>
      <Runner params={params} />
    </Suspense>
  );
}
