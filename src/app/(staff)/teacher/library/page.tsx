import type { Metadata } from "next";
import { Suspense } from "react";
import { LessonLibrary, type LibraryLesson } from "@/features/lessons/LessonLibrary";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Izlan kutubxonasi", robots: { index: false } };

async function Content() {
  await requireRole(["TEACHER", "ADMIN"]);
  const { lessons } = await apiGet<{ lessons: LibraryLesson[] }>("/staff/library");
  return <LessonLibrary lessons={lessons} />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="label grid min-h-[50vh] place-items-center">Yuklanmoqda...</div>}>
      <Content />
    </Suspense>
  );
}
