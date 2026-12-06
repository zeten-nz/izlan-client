import type { Metadata } from "next";
import { Suspense } from "react";
import { TeachersAdmin, type TeacherRow } from "@/features/staff/TeachersAdmin";
import { StaffLoading } from "@/features/staff/ui";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Admin: ustozlar", robots: { index: false } };

async function Teachers() {
  await requireRole("ADMIN");
  const { teachers } = await apiGet<{ teachers: TeacherRow[] }>("/admin/teachers");
  return <TeachersAdmin teachers={teachers} />;
}

export default function AdminTeachersPage() {
  return (
    <Suspense fallback={<StaffLoading />}>
      <Teachers />
    </Suspense>
  );
}
