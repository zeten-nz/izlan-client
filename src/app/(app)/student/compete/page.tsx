import type { Metadata } from "next";
import { Suspense } from "react";
import { CompetePage } from "@/features/compete/CompetePage";

export const metadata: Metadata = { title: "Musobaqa", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="grid min-h-[60vh] place-items-center text-small text-fg-muted">Yuklanmoqda...</div>}>
      <CompetePage />
    </Suspense>
  );
}
