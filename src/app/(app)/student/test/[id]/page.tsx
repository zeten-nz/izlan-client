import type { Metadata } from "next";
import { Suspense } from "react";
import { PlacementV2 } from "@/features/learn-v2/PlacementV2";

export const metadata: Metadata = { title: "Daraja testi", robots: { index: false } };

async function Runner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PlacementV2 id={id} />;
}

export default function TestPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="grid min-h-[60vh] place-items-center text-small text-fg-muted">Yuklanmoqda...</div>}>
      <Runner params={params} />
    </Suspense>
  );
}
