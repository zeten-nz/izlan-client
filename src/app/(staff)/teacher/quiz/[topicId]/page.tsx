import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { QuizEditor, type EditorData } from "@/features/quiz/QuizEditor";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.teacher");
  return { title: t("meta.quiz"), robots: { index: false } };
}

async function Editor({ params }: { params: Promise<{ topicId: string }> }) {
  const [{ topicId }, user] = await Promise.all([params, requireRole(["TEACHER", "ADMIN"])]);
  // Vakolatni server tekshiradi (begona mavzu -> 403 -> 404 sahifa)
  const data = await apiGet<EditorData>(`/staff/quizzes/topic/${topicId}`);
  const t = await getTranslations("staff.teacher");
  const back = user.role === "ADMIN" ? "/admin" : "/teacher/lessons";
  return (
    <StaffPage className="max-w-[860px]">
      <PageHeader back={{ href: back, label: user.role === "ADMIN" ? t("admin") : t("myLessons") }} title={data.topic.title} description={t("quizDesc")} />
      <QuizEditor data={data} />
    </StaffPage>
  );
}

export default function Page({ params }: { params: Promise<{ topicId: string }> }) {
  return (
    <Suspense fallback={<StaffLoading />}>
      <Editor params={params} />
    </Suspense>
  );
}
