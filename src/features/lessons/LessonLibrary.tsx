"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { Badge, Button, EmptyState } from "@/components/ui-v2";
import { ChipGroup, PageHeader, SearchInput, SelectField, StaffPage } from "@/features/staff/ui";
import { apiPost } from "@/lib/api";

export type LibraryLesson = {
  id: string;
  title: string;
  pages: number;
  topic: { id: string; title: string; ord: number; levelCode: string; directionId: string; directionTitle: string };
};

const norm = (s: string) => s.toLocaleLowerCase("uz").replace(/[ʻʼ‘’`´]/g, "'");
const PAGE = 30;

/**
 * Izlan kutubxonasi (U3.2): nashr qilingan rasmiy darslar. "Nusxa olish" — ustozga o'z (sinf) darsi sifatida qoralama
 * yaratadi; asl dars o'zgarmaydi. Natija toast'da: "Ochish" — nusxani muharrirda ochadi.
 */
export function LessonLibrary({ lessons }: { lessons: LibraryLesson[] }) {
  const t = useTranslations("staff.library");
  const tl = useTranslations("staff.lessons");
  const tc = useTranslations("staff.common");
  const router = useRouter();
  const [q, setQ] = useState("");
  const [dir, setDir] = useState("");
  const [level, setLevel] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState<Record<string, string>>({});
  const [limit, setLimit] = useState(PAGE);

  const dirs = useMemo(() => [...new Map(lessons.map((l) => [l.topic.directionId, l.topic.directionTitle])).entries()], [lessons]);
  const levels = useMemo(() => [...new Set(lessons.filter((l) => !dir || l.topic.directionId === dir).map((l) => l.topic.levelCode))], [lessons, dir]);
  const filtered = useMemo(() => {
    const s = norm(q.trim());
    return lessons.filter(
      (l) => (!dir || l.topic.directionId === dir) && (!level || l.topic.levelCode === level) && (!s || norm(l.title).includes(s) || norm(l.topic.title).includes(s)),
    );
  }, [lessons, q, dir, level]);

  const copy = async (l: LibraryLesson) => {
    setBusy(l.id);
    const r = await apiPost<{ id: string }>(`/staff/library/${l.id}/copy`, {});
    setBusy(null);
    if (!r.ok) {
      toast.error(r.message);
      return;
    }
    setCopied((m) => ({ ...m, [l.id]: r.data.id }));
    toast.success(t("added", { title: l.title }), {
      action: { label: t("open"), onClick: () => router.push(`/teacher/lessons/${r.data.id}`) },
    });
  };

  return (
    <StaffPage>
      <PageHeader
        back={{ href: "/teacher/lessons", label: tl("title") }}
        title={t("title")}
        description={t("description")}
      />

      {lessons.length === 0 ? (
        <EmptyState icon="library" title={t("emptyTitle")} text={t("emptyText")} />
      ) : (
        <>
          <section aria-label={tl("filterAria")} className="space-y-3">
            <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
              <SearchInput
                label={t("searchLabel")}
                placeholder={t("searchPh")}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setLimit(PAGE);
                }}
              />
              {dirs.length > 1 ? (
                <SelectField
                  compact
                  hideLabel
                  label={t("direction")}
                  value={dir}
                  onChange={(e) => {
                    setDir(e.target.value);
                    setLevel("");
                    setLimit(PAGE);
                  }}
                >
                  <option value="">{t("allDirections")}</option>
                  {dirs.map(([id, title]) => (
                    <option key={id} value={id}>
                      {title}
                    </option>
                  ))}
                </SelectField>
              ) : null}
            </div>
            {levels.length > 1 ? (
              <ChipGroup
                label={t("level")}
                value={level}
                onChange={(v) => {
                  setLevel(v);
                  setLimit(PAGE);
                }}
                options={[{ value: "", label: tc("all") }, ...levels.map((c) => ({ value: c, label: c }))]}
              />
            ) : null}
            <p className="text-small text-fg-muted" aria-live="polite">
              {t("count", { n: filtered.length })}
            </p>
          </section>

          {filtered.length === 0 ? (
            <EmptyState icon="search" title={tl("notFound")} text={t("notFoundText")} className="mt-4" />
          ) : (
            <>
              <ul className="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {filtered.slice(0, limit).map((l) => (
                  <li
                    key={l.id}
                    className="flex flex-col justify-between gap-4 rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:ring-0"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone="brand">{l.topic.levelCode}</Badge>
                        <Badge>
                          {t("pages", { n: l.pages })}
                        </Badge>
                      </div>
                      <h2 className="mt-2 break-words text-h2">{l.title}</h2>
                      <p className="mt-1 break-words text-small text-fg-muted">
                        {l.topic.directionTitle} · {l.topic.ord}. {l.topic.title}
                      </p>
                    </div>
                    {copied[l.id] ? (
                      <Button variant="secondary" size="sm" className="h-11" onClick={() => router.push(`/teacher/lessons/${copied[l.id]}`)}>
                        <Icon name="check" size={16} />
                        {t("copiedOpen")}
                      </Button>
                    ) : (
                      <Button size="sm" className="h-11" iconLeft="copy" loading={busy === l.id} disabled={busy !== null} onClick={() => void copy(l)}>
                        {t("copy")}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              {filtered.length > limit ? (
                <div className="mt-5 flex justify-center">
                  <Button variant="secondary" onClick={() => setLimit((n) => n + PAGE)}>
                    {t("more", { n: filtered.length - limit })}
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </>
      )}
    </StaffPage>
  );
}
