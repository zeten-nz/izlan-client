import type { Metadata } from "next";
import { Suspense } from "react";
import { StudentClassesPage } from "@/features/classroom/StudentClasses";

export const metadata: Metadata = { title: "Ustoz sinflari", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="label grid min-h-[60vh] place-items-center">Yuklanmoqda...</div>}>
      <StudentClassesPage />
    </Suspense>
  );
}
