import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { StaffLoading } from "@/features/staff/ui";
import { LessonLibrary, type LibraryLesson } from "@/features/lessons/LessonLibrary";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.teacher");
  return { title: t("meta.library"), robots: { index: false } };
}

async function Content() {
  await requireRole(["TEACHER", "ADMIN"]);
  const { lessons } = await apiGet<{ lessons: LibraryLesson[] }>("/staff/library");
  return <LessonLibrary lessons={lessons} />;
}

export default function Page() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <Content />
    </Suspense>
  );
}
