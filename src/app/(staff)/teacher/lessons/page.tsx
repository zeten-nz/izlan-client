import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { StaffLoading } from "@/features/staff/ui";
import { TeacherLessons, type CatalogDirection, type LessonRow } from "@/features/lessons/TeacherLessons";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.teacher");
  return { title: t("meta.lessons"), robots: { index: false } };
}

async function Lessons() {
  await requireRole(["TEACHER", "ADMIN"]);
  const [{ lessons, canCatalog }, { directions }] = await Promise.all([
    apiGet<{ lessons: LessonRow[]; canCatalog: boolean }>("/staff/lessons"),
    apiGet<{ directions: CatalogDirection[] }>("/staff/catalog"),
  ]);
  return <TeacherLessons lessons={lessons} canCatalog={canCatalog} directions={directions.filter((d) => d.levels.some((l) => l.topics.length))} />;
}

export default function TeacherLessonsPage() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <Lessons />
    </Suspense>
  );
}
