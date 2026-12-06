import type { Metadata } from "next";
import { Suspense } from "react";
import { TeacherClasses } from "@/features/classroom/TeacherClasses";
import type { TeacherClassRow } from "@/features/classroom/types";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Sinflarim", robots: { index: false } };

async function Content() {
  await requireRole(["TEACHER", "ADMIN"]);
  const { classes } = await apiGet<{ classes: TeacherClassRow[] }>("/staff/classes");
  return <TeacherClasses classes={classes} />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="label grid min-h-[50vh] place-items-center">Yuklanmoqda...</div>}>
      <Content />
    </Suspense>
  );
}
