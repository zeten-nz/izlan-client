"use client";

import { useTranslations } from "next-intl";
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
  const t = useTranslations("staff.admin.teachers");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [adding, setAdding] = useState(() => searchParams.get("add") === "1");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const s = norm(q.trim());
    if (!s) return teachers;
    return teachers.filter((r) => [r.firstName, r.lastName, `${r.firstName} ${r.lastName}`, r.username, r.email].some((x) => norm(x).includes(s)));
  }, [teachers, q]);

  return (
    <StaffPage>
      <PageHeader
        title={t("title")}
        description={t("description")}
        meta={<span className="text-small text-fg-muted">{t("count", { n: teachers.length })}</span>}
        actions={
          <Button iconLeft="plus" onClick={() => setAdding(true)} data-testid="add-teacher">
            {t("add")}
          </Button>
        }
      />

      <Sheet open={adding} onOpenChange={setAdding} title={t("add")}>
        <p className="mb-4 text-small text-fg-muted">
          {t("sheetHint")}
        </p>
        <AddTeacherForm onCreated={() => router.refresh()} />
      </Sheet>

      {teachers.length === 0 ? (
        <EmptyState
          icon="teacher"
          title={t("emptyTitle")}
          text={t("emptyText")}
          action={
            <Button iconLeft="plus" onClick={() => setAdding(true)}>
              {t("add")}
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-4 max-w-md">
            <SearchInput label={t("searchLabel")} placeholder={t("searchPlaceholder")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {shown.length === 0 ? (
            <EmptyState icon="search" title={t("notFound")} text={t("notFoundText")} />
          ) : (
            <>
              {/* Desktop: jadval */}
              <div className="hidden overflow-hidden rounded-card bg-surface shadow-card ring-1 ring-inset ring-line/70 md:block max:border-[3px] max:border-fg max:ring-0">
                <table className="w-full text-left text-small" data-testid="teachers-table">
                  <thead className="border-b border-line text-caption font-semibold text-fg-muted max:border-b-2 max:border-fg max:text-fg">
                    <tr>
                      <th scope="col" className="px-4 py-3">
                        {t("col.teacher")}
                      </th>
                      <th scope="col" className="px-4 py-3">
                        {t("col.email")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        {t("col.classes")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        {t("col.lessons")}
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        {t("col.added")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line max:divide-y-2 max:divide-fg">
                    {shown.map((r) => (
                      <tr key={r.id} className="hover:bg-surface-2/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={`${r.firstName} ${r.lastName}`} size={36} />
                            <div className="min-w-0">
                              <p className="truncate text-body font-semibold">
                                {r.firstName} {r.lastName}
                              </p>
                              <p className="truncate text-fg-muted">@{r.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-[260px] truncate px-4 py-3 text-fg-muted">{r.email}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{r.classes}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{r.lessons}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right text-fg-muted tabular-nums">{fmtDayTime(r.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Mobil: kartalar */}
              <ul className="space-y-3 md:hidden">
                {shown.map((r) => (
                  <li key={r.id} className="rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:ring-0">
                    <div className="flex items-center gap-3">
                      <Avatar name={`${r.firstName} ${r.lastName}`} size={40} />
                      <div className="min-w-0">
                        <p className="break-words text-body font-semibold">
                          {r.firstName} {r.lastName}
                        </p>
                        <p className="break-all text-small text-fg-muted">
                          @{r.username} · {r.email}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-small text-fg-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="classes" size={16} />
                        {t("classesN", { n: r.classes })}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="lesson" size={16} />
                        {t("lessonsN", { n: r.lessons })}
                      </span>
                      <span>{t("addedAt", { date: fmtDayTime(r.createdAt) })}</span>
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
