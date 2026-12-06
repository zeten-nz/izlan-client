import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ROUTES } from "@/config/routes";
import { StudentQuestions } from "@/features/classroom/StudentQuestions";
import type { StudentQuestion } from "@/features/classroom/types";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Savollarim", robots: { index: false } };

async function Content() {
  await requireRole("STUDENT");
  const { questions } = await apiGet<{ questions: StudentQuestion[] }>("/learning/questions");
  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 sm:px-8 sm:py-10">
      <Link href={`${ROUTES.student}/classes`} className="font-bold underline decoration-[3px] underline-offset-4 hover:bg-acid">
        ← Ustoz sinflari
      </Link>
      <h1 className="display mt-4 text-[clamp(32px,5vw,60px)]">
        Savollarim<span className="text-tomato">.</span>
      </h1>
      <p className="mt-2 max-w-xl text-lg leading-snug">Darsda tushunmagan joyingiz haqida ustozingizga yozgan savollaringiz va javoblar.</p>
      <StudentQuestions initial={questions} />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="label grid min-h-[60vh] place-items-center">Yuklanmoqda...</div>}>
      <Content />
    </Suspense>
  );
}
