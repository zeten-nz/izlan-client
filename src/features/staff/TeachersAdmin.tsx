"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Avatar, Button, EmptyState, Sheet } from "@/components/ui-v2";
import { fmtDayTime } from "@/features/profile/format";
import { AddTeacherForm } from "./AddTeacherForm";
import { PageHeader, SearchInput, StaffPage } from "./ui";

export type TeacherRow = {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  createdAt: string;
  classes: number;
  lessons: number;
};

const norm = (s: string) => s.toLocaleLowerCase("uz").replace(/[ʻʼ‘’`´]/g, "'");

/**
 * Ustozlar (docs/ustoz-admin U5.2, Q4 = A): ro'yxat + qidiruv (faqat ko'rish). "Ustoz qo'shish" — varaq;
 * `?add=1` bilan kelinsa darhol ochiladi. Bloklash/parol tiklash — alohida vazifa (xavfsizlik qarori).
 */
export function TeachersAdmin({ teachers }: { teachers: TeacherRow[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [adding, setAdding] = useState(() => searchParams.get("add") === "1");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const s = norm(q.trim());
    if (!s) return teachers;
    return teachers.filter((t) => [t.firstName, t.lastName, `${t.firstName} ${t.lastName}`, t.username, t.email].some((x) => norm(x).includes(s)));
  }, [teachers, q]);

  return (
    <StaffPage>
      <PageHeader
        title="Ustozlar"
        description="Izlandagi ustozlar: sinflari va darslari. Yangi ustozni shu yerdan qo'shasiz."
        meta={<span className="text-small text-fg-muted">{teachers.length} ta ustoz</span>}
        actions={
          <Button iconLeft="plus" onClick={() => setAdding(true)} data-testid="add-teacher">
            Ustoz qo&apos;shish
          </Button>
        }
      />

      <Sheet open={adding} onOpenChange={setAdding} title="Ustoz qo'shish">
        <p className="mb-4 text-small text-fg-muted">
          Ustozning ma&apos;lumotlari va boshlang&apos;ich parolini kiriting. Ustoz shu username yoki email bilan kiradi.
        </p>
        <AddTeacherForm onCreated={() => router.refresh()} />
      </Sheet>

      {teachers.length === 0 ? (
        <EmptyState
          icon="teacher"
          title="Hali ustoz yo'q"
          text="Birinchi ustozni qo'shing — u sinf yaratib, darslarini o'quvchilarga beradi."
          action={
            <Button iconLeft="plus" onClick={() => setAdding(true)}>
              Ustoz qo&apos;shish
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-4 max-w-md">
            <SearchInput label="Ustozni qidirish" placeholder="Ism, username yoki email…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {shown.length === 0 ? (
            <EmptyState icon="search" title="Hech kim topilmadi" text="Boshqa so'z bilan qidiring." />
          ) : (
            <>
              {/* Desktop: jadval */}
              <div className="hidden overflow-hidden rounded-card bg-surface shadow-card ring-1 ring-inset ring-line/70 md:block max:border-[3px] max:border-fg max:ring-0">
                <table className="w-full text-left text-small" data-testid="teachers-table">
                  <thead className="border-b border-line text-caption font-semibold text-fg-muted max:border-b-2 max:border-fg max:text-fg">
                    <tr>
                      <th scope="col" className="px-4 py-3">
                        Ustoz
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Email
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Sinflar
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Darslar
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Qo&apos;shilgan
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line max:divide-y-2 max:divide-fg">
                    {shown.map((t) => (
                      <tr key={t.id} className="hover:bg-surface-2/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={`${t.firstName} ${t.lastName}`} size={36} />
                            <div className="min-w-0">
                              <p className="truncate text-body font-semibold">
                                {t.firstName} {t.lastName}
                              </p>
                              <p className="truncate text-fg-muted">@{t.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-[260px] truncate px-4 py-3 text-fg-muted">{t.email}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{t.classes}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{t.lessons}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right text-fg-muted tabular-nums">{fmtDayTime(t.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Mobil: kartalar */}
              <ul className="space-y-3 md:hidden">
                {shown.map((t) => (
                  <li key={t.id} className="rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:ring-0">
                    <div className="flex items-center gap-3">
                      <Avatar name={`${t.firstName} ${t.lastName}`} size={40} />
                      <div className="min-w-0">
                        <p className="break-words text-body font-semibold">
                          {t.firstName} {t.lastName}
                        </p>
                        <p className="break-all text-small text-fg-muted">
                          @{t.username} · {t.email}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-small text-fg-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="classes" size={16} />
                        {t.classes} sinf
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="lesson" size={16} />
                        {t.lessons} dars
                      </span>
                      <span>Qo&apos;shilgan: {fmtDayTime(t.createdAt)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </StaffPage>
  );
}
