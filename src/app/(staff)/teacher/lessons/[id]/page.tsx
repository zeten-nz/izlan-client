import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LoadingText } from "@/features/staff/ui";
import { LessonEditor, type EditorInitial } from "@/features/lessons/editor/LessonEditor";
import registry from "@/generated/grammar-registry.json";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.teacher");
  return { title: t("meta.editor"), robots: { index: false } };
}

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["TEACHER", "ADMIN"]);
  const { id } = await params;
  const lesson = await apiGet<EditorInitial & { topicId: string }>(`/staff/lessons/${id}`);
  return (
    <LessonEditor
      key={lesson.id}
      initial={{ id: lesson.id, title: lesson.title, draft: lesson.draft, published: lesson.published }}
      grammarRegistryVersion={registry.version}
    />
  );
}

export default function LessonEditorPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingText />}>
      <Editor params={params} />
    </Suspense>
  );
}
