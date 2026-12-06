import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { StaffLoading } from "@/features/staff/ui";
import { TeacherClasses } from "@/features/classroom/TeacherClasses";
import type { TeacherClassRow } from "@/features/classroom/types";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.teacher");
  return { title: t("meta.classes"), robots: { index: false } };
}

async function Content() {
  await requireRole(["TEACHER", "ADMIN"]);
  const { classes } = await apiGet<{ classes: TeacherClassRow[] }>("/staff/classes");
  return <TeacherClasses classes={classes} />;
}

export default function Page() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <Content />
    </Suspense>
  );
}
