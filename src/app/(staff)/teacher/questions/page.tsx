import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { StaffLoading } from "@/features/staff/ui";
import { TeacherInbox } from "@/features/classroom/TeacherInbox";
import type { QuestionGroup, TeacherClassRow, TeacherQuestion } from "@/features/classroom/types";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.teacher");
  return { title: t("meta.questions"), robots: { index: false } };
}

type Search = Promise<{ classId?: string; status?: string }>;
const STATUSES = new Set(["open", "answered", "resolved", "all"]);

async function Content({ searchParams }: { searchParams: Search }) {
  await requireRole(["TEACHER", "ADMIN"]);
  const sp = await searchParams;
  const classId = sp.classId && /^[0-9a-f-]{36}$/i.test(sp.classId) ? sp.classId : "";
  const status = sp.status && STATUSES.has(sp.status) ? sp.status : "open";
  const qs = new URLSearchParams({ status, ...(classId ? { classId } : {}) });
  const [inbox, cls] = await Promise.all([
    apiGet<{ groups: QuestionGroup[]; questions: TeacherQuestion[] }>(`/staff/questions?${qs}`),
    apiGet<{ classes: TeacherClassRow[] }>("/staff/classes"),
  ]);
  return <TeacherInbox groups={inbox.groups} questions={inbox.questions} classes={cls.classes} filter={{ classId, status }} />;
}

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<StaffLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
