"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ROUTES } from "@/config/routes";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import { fmtDayTime } from "@/features/profile/format";
import { KIND_LABEL, STATUS_LABEL, type StudentQuestion } from "./types";

// SSR va brauzerda bir xil natija (hydration mos kelishi uchun), Asia/Tashkent
const fmt = fmtDayTime;

/** O'quvchining savollari va ustoz javoblari. Sahifa ochilganda yangi javoblar "ko'rildi" deb belgilanadi. */
export function StudentQuestions({ initial }: { initial: StudentQuestion[] }) {
  const [items, setItems] = useState(initial);
  // "Yangi" belgisi birinchi ko'rinishda qoladi, serverda esa ko'rildi deb yoziladi
  const [fresh] = useState(() => new Set(initial.filter((q) => q.unread).map((q) => q.id)));

  useEffect(() => {
    if (fresh.size) void apiPost("/learning/questions/seen", {});
  }, [fresh]);

  const resolve = async (id: string) => {
    const r = await apiPost(`/learning/questions/${id}/resolve`, {});
    if (r.ok) setItems((xs) => xs.map((q) => (q.id === id ? { ...q, status: "RESOLVED" } : q)));
  };

  if (items.length === 0) {
    return (
      <p className="mt-8 border-[3px] border-dashed border-ink bg-white p-6 text-lg">
        Hali savol yubormagansiz. Ustoz sinfidagi darsda tushunmagan joyingizda <b>&quot;Ustozga savol&quot;</b> tugmasini bosing.
      </p>
    );
  }

  return (
    <ul className="mt-8 space-y-4">
      {items.map((q) => (
        <li key={q.id} className={cn("border-[3px] border-ink bg-white p-4 sm:p-5", fresh.has(q.id) && "shadow-[6px_6px_0_0_var(--color-cobalt)]")}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="label break-words">
                {q.classroom.name} · {q.classroom.teacherName}
              </p>
              <Link href={`${ROUTES.student}/lesson/${q.lessonId}?from=class&page=${encodeURIComponent(q.pageId)}`} className="mt-1 block break-words font-bold underline decoration-2 underline-offset-2 hover:bg-acid">
                {q.lessonTitle} · {q.pageIndex + 1}-sahifa{q.pageTitle ? ` (${q.pageTitle})` : ""}
              </Link>
            </div>
            <span className={cn("label shrink-0 border-[3px] border-ink px-2 py-1", q.status === "OPEN" ? "bg-paper" : q.status === "ANSWERED" ? "bg-acid" : "bg-sky")}>
              {fresh.has(q.id) ? "Yangi javob" : STATUS_LABEL[q.status]}
            </span>
          </div>
          <p className="mt-3 break-words">
            <b>{KIND_LABEL[q.kind]}</b>
            {q.text ? `: ${q.text}` : ""}
          </p>
          <p className="label mt-1 opacity-70">{fmt(q.createdAt)}</p>
          {q.reply ? (
            <div className="mt-3 border-l-[6px] border-acid bg-paper p-3">
              <p className="label">Ustoz javobi · {fmt(q.reply.at)}</p>
              <p className="mt-1 whitespace-pre-line break-words">{q.reply.text}</p>
              {q.status !== "RESOLVED" ? (
                <button type="button" onClick={() => resolve(q.id)} className="mt-3 border-[3px] border-ink bg-acid px-3 py-1.5 text-sm font-black uppercase">
                  Tushundim ✓
                </button>
              ) : null}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
