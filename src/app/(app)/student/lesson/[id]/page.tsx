import type { Metadata } from "next";
import { Suspense } from "react";
import { ROUTES } from "@/config/routes";
import { StudentLessonRunner } from "@/features/lessons/player/StudentLessonRunner";
import type { PlayerView } from "@/features/lessons/types";
import { apiGet } from "@/server/api";

export const metadata: Metadata = { title: "Dars", robots: { index: false } };

type Params = Promise<{ id: string }>;
type Search = Promise<{ page?: string; from?: string }>;

async function LessonContent({ params, searchParams }: { params: Params; searchParams: Search }) {
  const [{ id }, { page, from }] = await Promise.all([params, searchParams]);
  const view = await apiGet<PlayerView>(`/learning/lessons/${id}`, { forbiddenTo: ROUTES.student });
  // Ustoz sinfidan ochilgan dars — sinflar ro'yxatiga qaytadi (mavzu sahifasi bu o'quvchiga yopiq bo'lishi mumkin)
  // Sinf orqali ochiq dars: Daftar/Savollarim havolalaridan kelganda ham sinflarga qaytadi
  const fromClass = !!view.classroom && (from === "class" || from === undefined);
  const backHref = fromClass ? `${ROUTES.student}/classes` : `${ROUTES.student}/topic/${view.lesson.topicId}?stay=1`;
  return <StudentLessonRunner initial={view} backHref={backHref} backLabel={fromClass ? "Ustoz sinflari" : undefined} startPageId={page} />;
}

export default function LessonPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <Suspense fallback={<div className="label grid min-h-[60vh] place-items-center">Yuklanmoqda...</div>}>
      <LessonContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
