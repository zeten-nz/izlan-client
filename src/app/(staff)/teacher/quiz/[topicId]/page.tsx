import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, StaffLoading, StaffPage } from "@/features/staff/ui";
import { QuizEditor, type EditorData } from "@/features/quiz/QuizEditor";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Mavzu testi", robots: { index: false } };

async function Editor({ params }: { params: Promise<{ topicId: string }> }) {
  const [{ topicId }, user] = await Promise.all([params, requireRole(["TEACHER", "ADMIN"])]);
  // Vakolatni server tekshiradi (begona mavzu -> 403 -> 404 sahifa)
  const data = await apiGet<EditorData>(`/staff/quizzes/topic/${topicId}`);
  const back = user.role === "ADMIN" ? "/admin" : "/teacher/lessons";
  return (
    <StaffPage className="max-w-[860px]">
      <PageHeader back={{ href: back, label: user.role === "ADMIN" ? "Admin" : "Darslarim" }} title={data.topic.title} description="Mavzu testi: o'quvchi mavzuni tugatgach yechadi." />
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
