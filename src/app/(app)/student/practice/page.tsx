import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticePage } from "@/features/practice/PracticePage";

export const metadata: Metadata = { title: "Mashq", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="grid min-h-[60vh] place-items-center text-small text-fg-muted">Yuklanmoqda...</div>}>
      <PracticePage />
    </Suspense>
  );
}
