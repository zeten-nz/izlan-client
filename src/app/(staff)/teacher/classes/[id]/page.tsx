import type { Metadata } from "next";
import { Suspense } from "react";
import { TeacherClassDetailView } from "@/features/classroom/TeacherClassDetail";
import type { TeacherClassDetail } from "@/features/classroom/types";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Sinf", robots: { index: false } };

type MyLesson = { id: string; title: string; published: unknown; topic: { title: string; levelCode: string } };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["TEACHER", "ADMIN"]);
  const { id } = await params;
  const [data, mine] = await Promise.all([
    apiGet<TeacherClassDetail>(`/staff/classes/${id}`),
    apiGet<{ lessons: (MyLesson & { scope: string })[] }>("/staff/lessons"),
  ]);
  // /staff/lessons ustozga faqat o'z darslarini qaytaradi (ADMIN — hammasini); server biriktirishda ham tekshiradi
  return <TeacherClassDetailView key={data.id} data={data} myLessons={mine.lessons} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="label grid min-h-[50vh] place-items-center">Yuklanmoqda...</div>}>
      <Content params={params} />
    </Suspense>
  );
}
