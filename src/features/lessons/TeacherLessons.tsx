"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { Badge, Button, Dialog, EmptyState } from "@/components/ui-v2";
import { Field, FormAlert } from "@/features/auth/components/fields";
import { ActionMenu, ChipGroup, PageHeader, Pager, SearchInput, SelectField, StaffPage, useConfirm } from "@/features/staff/ui";
import { apiPost, apiSend } from "@/lib/api";
import { cn } from "@/lib/cn";
import { LESSON_TEMPLATES } from "./editor/templates";

export type CatalogDirection = { id: string; title: string; levels: { id: string; code: string; title: string; topics: { id: string; ord: number; title: string }[] }[] };
export type LessonRow = {
  id: string;
  title: string;
  updatedAt: string;
  published: { rev: number; at: string } | null;
  /** CATALOG = Izlan dasturi (hamma o'quvchi), CLASS = faqat sinflarim */
  scope: "CATALOG" | "CLASS";
  topic: { id: string; title: string; ord: number; levelId: string; levelCode: string; levelOrd: number; directionId: string; directionTitle: string };
  /** Dastur tartibi: [yo'nalish, daraja, mavzu, dars] */
  order: number[];
};

const PAGE_SIZE = 10;
type Status = "all" | "published" | "draft";
type Sort = "course" | "recent";
type Filters = { q: string; dir: string; level: string; topic: string; status: Status; sort: Sort; page: number };

/** Filtr URL'da saqlanadi: darsni tahrirlab qaytganda ro'yxat o'sha holatda ochiladi. */
function readFilters(sp: URLSearchParams): Filters {
  const status = sp.get("status");
  return {
    q: sp.get("q") ?? "",
    dir: sp.get("dir") ?? "",
    level: sp.get("level") ?? "",
    topic: sp.get("topic") ?? "",
    status: status === "published" || status === "draft" ? status : "all",
    sort: sp.get("sort") === "recent" ? "recent" : "course",
    page: Math.max(1, Number(sp.get("page")) || 1),
  };
}

function writeFilters(f: Filters) {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.dir) sp.set("dir", f.dir);
  if (f.level) sp.set("level", f.level);
  if (f.topic) sp.set("topic", f.topic);
  if (f.status !== "all") sp.set("status", f.status);
  if (f.sort !== "course") sp.set("sort", f.sort);
  if (f.page > 1) sp.set("page", String(f.page));
  const qs = sp.toString();
  window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  try {
    sessionStorage.setItem(FILTER_KEY, qs);
  } catch {
    // saqlab bo'lmasa — faqat URL'da qoladi
  }
}

const FILTER_KEY = "izlan.teacherLessons.filters";

/** Muharrirdan ro'yxatga qaytish: oxirgi filtr (sessiyadan) bilan ochiladi. */
export function BackToLessons({ className, children }: { className?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <Link
      href="/teacher/lessons"
      className={className}
      onClick={(e) => {
        let saved: string | null = null;
        try {
          saved = sessionStorage.getItem(FILTER_KEY);
        } catch {
          // sessiya xotirasi yo'q — filtrsiz ochiladi
        }
        if (!saved) return;
        e.preventDefault();
        router.push(`/teacher/lessons?${saved}`);
      }}
    >
      {children}
    </Link>
  );
}

const norm = (s: string) => s.toLocaleLowerCase("uz").replace(/[ʻʼ‘’`´]/g, "'");

const byOrder = (a: LessonRow, b: LessonRow) => {
  for (let i = 0; i < 4; i++) if (a.order[i] !== b.order[i]) return a.order[i] - b.order[i];
  return a.title.localeCompare(b.title);
};

const presentHref = (l: LessonRow) => `/teacher/lessons/${l.id}/present${l.published ? "" : "?source=draft"}`;

/** Ustoz: Darslarim (U3.1) — bitta asosiy amal "Yangi dars", qidiruv + holat chiplari, qatorda 2 amal + "⋯". */
export function TeacherLessons({ lessons, directions, canCatalog }: { lessons: LessonRow[]; directions: CatalogDirection[]; canCatalog: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => readFilters(new URLSearchParams(searchParams.toString())));
  const update = (patch: Partial<Filters>) => {
    // Har qanday filtr o'zgarsa — birinchi sahifaga; faqat sahifa o'zgarsa — o'sha sahifa
    const next = { ...filters, page: 1, ...patch };
    setFilters(next);
    writeFilters(next);
  };
  const [moreFilters, setMoreFilters] = useState(() => Boolean(filters.dir || filters.sort !== "course"));
  // Bosh sahifadan "Yangi dars" (?new=1) — oyna darhol ochiladi
  const [createOpen, setCreateOpen] = useState(() => searchParams.get("new") === "1");
  const [ask, confirmDialog] = useConfirm();

  const fLevels = useMemo(() => directions.find((d) => d.id === filters.dir)?.levels ?? [], [directions, filters.dir]);
  const fTopics = useMemo(() => fLevels.find((l) => l.id === filters.level)?.topics ?? [], [fLevels, filters.level]);

  const filtered = useMemo(() => {
    const q = norm(filters.q.trim());
    const rows = lessons.filter(
      (l) =>
        (!filters.dir || l.topic.directionId === filters.dir) &&
        (!filters.level || l.topic.levelId === filters.level) &&
        (!filters.topic || l.topic.id === filters.topic) &&
        (filters.status === "all" || (filters.status === "published") === Boolean(l.published)) &&
        (!q || norm(l.title).includes(q) || norm(l.topic.title).includes(q)),
    );
    return filters.sort === "course" ? [...rows].sort(byOrder) : rows; // server allaqachon updatedAt desc
  }, [lessons, filters]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(filters.page, pages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const extraCount = [filters.dir, filters.level, filters.topic].filter(Boolean).length + (filters.sort !== "course" ? 1 : 0);
  const hasFilter = Boolean(filters.q || filters.dir || filters.status !== "all");
  const counts = useMemo(() => ({ published: lessons.filter((l) => l.published).length, draft: lessons.filter((l) => !l.published).length }), [lessons]);

  const [busy, setBusy] = useState<string | null>(null);

  const act = async (l: LessonRow, what: "duplicate" | "unpublish" | "delete") => {
    if (what === "delete") {
      const ok = await ask({ title: "Dars o'chirilsinmi?", text: `"${l.title}" butunlay o'chiriladi. Buni qaytarib bo'lmaydi.`, confirm: "O'chirish", danger: true });
      if (!ok) return;
    }
    if (what === "unpublish") {
      const ok = await ask({ title: "Nashrdan olinsinmi?", text: "O'quvchilar bu darsni ko'rmay qoladi. Qoralama saqlanadi, keyin qayta nashr qilishingiz mumkin.", confirm: "Nashrdan olish" });
      if (!ok) return;
    }
    setBusy(l.id);
    const r = what === "delete" ? await apiSend("DELETE", `/staff/lessons/${l.id}`) : await apiPost(`/staff/lessons/${l.id}/${what}`, {});
    setBusy(null);
    if (!r.ok) toast.error(r.message);
    else {
      toast.success(what === "delete" ? "Dars o'chirildi" : what === "duplicate" ? "Nusxa yaratildi" : "Dars nashrdan olindi");
      router.refresh();
    }
  };

  return (
    <StaffPage>
      <PageHeader
        title="Darslarim"
        description="Dars yarating, tahrirlang va sinfda doskada ko'rsating."
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link href="/teacher/library">
                <Icon name="library" size={20} />
                Kutubxona
              </Link>
            </Button>
            <Button iconLeft="plus" onClick={() => setCreateOpen(true)} data-testid="new-lesson">
              Yangi dars
            </Button>
          </>
        }
      />

      <CreateLessonDialog open={createOpen} onOpenChange={setCreateOpen} directions={directions} canCatalog={canCatalog} />
      {confirmDialog}

      {lessons.length === 0 ? (
        <EmptyState
          icon="lesson"
          title="Hali dars yo'q"
          text="Birinchi darsingizni shablondan yarating yoki kutubxonadagi tayyor darsdan nusxa oling."
          action={
            <Button iconLeft="plus" onClick={() => setCreateOpen(true)}>
              Yangi dars
            </Button>
          }
        />
      ) : (
        <>
          <section aria-label="Qidiruv va filtr" className="space-y-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <SearchInput label="Darslar ichidan qidirish" placeholder="Dars yoki mavzu nomi…" value={filters.q} onChange={(e) => update({ q: e.target.value })} className="md:max-w-sm md:flex-1" />
              <div className="flex min-w-0 items-center gap-2">
                <ChipGroup
                  label="Holati"
                  value={filters.status}
                  onChange={(status) => update({ status })}
                  options={[
                    { value: "all", label: `Hammasi · ${lessons.length}` },
                    { value: "published", label: `Nashr · ${counts.published}` },
                    { value: "draft", label: `Qoralama · ${counts.draft}` },
                  ]}
                  className="min-w-0"
                />
                <button
                  type="button"
                  aria-expanded={moreFilters}
                  aria-controls="lesson-more-filters"
                  onClick={() => setMoreFilters((v) => !v)}
                  className={cn(
                    "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-small font-semibold ring-1 ring-inset ring-line hover:bg-surface-2 max:rounded-none max:border-2 max:border-fg max:ring-0",
                    moreFilters && "bg-surface-2",
                  )}
                >
                  <Icon name="filter" size={18} />
                  Filtr
                  {extraCount ? <span className="inline-grid size-5 place-items-center rounded-full bg-fg text-caption text-fg-inverse max:rounded-none">{extraCount}</span> : null}
                </button>
              </div>
            </div>
            {moreFilters && (
              <div id="lesson-more-filters" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SelectField compact label="Yo'nalish" value={filters.dir} onChange={(e) => update({ dir: e.target.value, level: "", topic: "" })}>
                  <option value="">Hammasi</option>
                  {directions.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </SelectField>
                <SelectField compact label="Daraja" value={filters.level} disabled={!filters.dir} onChange={(e) => update({ level: e.target.value, topic: "" })}>
                  <option value="">Hammasi</option>
                  {fLevels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.code} · {l.title}
                    </option>
                  ))}
                </SelectField>
                <SelectField compact label="Mavzu" value={filters.topic} disabled={!filters.level} onChange={(e) => update({ topic: e.target.value })}>
                  <option value="">Hammasi</option>
                  {fTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.ord}. {t.title}
                    </option>
                  ))}
                </SelectField>
                <SelectField compact label="Tartib" value={filters.sort} onChange={(e) => update({ sort: e.target.value as Sort })}>
                  <option value="course">Dastur bo&apos;yicha</option>
                  <option value="recent">Oxirgi o&apos;zgarish</option>
                </SelectField>
              </div>
            )}
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
              <p className="text-small text-fg-muted" aria-live="polite">
                {filtered.length === lessons.length ? `${lessons.length} ta dars` : `${lessons.length} tadan ${filtered.length} tasi topildi`}
              </p>
              {hasFilter ? (
                <Button variant="ghost" size="sm" className="h-11" onClick={() => update({ q: "", dir: "", level: "", topic: "", status: "all" })}>
                  Filtrni tozalash
                </Button>
              ) : null}
            </div>
          </section>

          {filtered.length === 0 ? (
            <EmptyState icon="search" title="Hech narsa topilmadi" text="Qidiruv so'zini yoki filtrni o'zgartiring." className="mt-4" />
          ) : (
            <ul className="mt-2 space-y-3">
              {visible.map((l) => (
                <li
                  key={l.id}
                  className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 sm:flex-row sm:items-center max:border-[3px] max:border-fg max:ring-0"
                  data-testid="lesson-row"
                >
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-h2">
                      <Link href={`/teacher/lessons/${l.id}`} className="hover:underline">
                        {l.title}
                      </Link>
                    </h2>
                    <p className="mt-1 text-small text-fg-muted">
                      {l.topic.directionTitle} · {l.topic.levelCode} · {l.topic.title}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge tone={l.published ? "success" : "neutral"}>{l.published ? "Nashr qilingan" : "Qoralama"}</Badge>
                      {canCatalog ? <Badge tone={l.scope === "CATALOG" ? "accent" : "neutral"}>{l.scope === "CATALOG" ? "Izlan dasturi" : "Sinf darsi"}</Badge> : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button asChild variant="secondary" size="sm" className="h-11 flex-1 px-4 sm:flex-none">
                      <Link href={`/teacher/lessons/${l.id}`}>
                        <Icon name="edit" size={16} />
                        Tahrirlash
                      </Link>
                    </Button>
                    <Button asChild variant="ghost" size="sm" className="h-11 flex-1 px-4 sm:flex-none">
                      <Link href={presentHref(l)}>
                        <Icon name="present" size={16} />
                        Sinfda ko&apos;rsatish
                      </Link>
                    </Button>
                    <ActionMenu
                      label={`"${l.title}" — boshqa amallar`}
                      items={[
                        { label: "Mavzu testi", icon: "test", href: `/teacher/quiz/${l.topic.id}` },
                        { label: "Nusxa olish", icon: "copy", onSelect: () => void act(l, "duplicate"), disabled: busy === l.id },
                        ...(l.published ? [{ label: "Nashrdan olish", icon: "unpublish" as const, onSelect: () => void act(l, "unpublish"), disabled: busy === l.id }] : []),
                        "separator",
                        { label: "O'chirish", icon: "trash", danger: true, onSelect: () => void act(l, "delete"), disabled: busy === l.id },
                      ]}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}

          <Pager page={page} pages={pages} onPage={(p) => update({ ...filters, page: p })} />
        </>
      )}
    </StaffPage>
  );
}

const TPL_ICON = ["lesson", "grammar", "test", "practice"] as const;

/** "Yangi dars" oynasi: yo'nalish → daraja → mavzu → shablon → nom. */
function CreateLessonDialog({
  open,
  onOpenChange,
  directions,
  canCatalog,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  directions: CatalogDirection[];
  canCatalog: boolean;
}) {
  const router = useRouter();
  const [dirId, setDirId] = useState(directions[0]?.id ?? "");
  const levels = useMemo(() => directions.find((d) => d.id === dirId)?.levels ?? [], [directions, dirId]);
  const [levelId, setLevelId] = useState(levels[0]?.id ?? "");
  const topics = useMemo(() => levels.find((l) => l.id === levelId)?.topics ?? [], [levels, levelId]);
  const [topicId, setTopicId] = useState(topics[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState("new-topic");
  const [scope, setScope] = useState<"CLASS" | "CATALOG">("CLASS");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    const doc = LESSON_TEMPLATES.find((t) => t.id === template)?.build() ?? null;
    const r = await apiPost<{ id: string }>("/staff/lessons", { topicId, title, ...(doc ? { doc } : {}), ...(canCatalog ? { scope } : {}) });
    if (r.ok) router.push(`/teacher/lessons/${r.data.id}`);
    else {
      setError(r.fieldErrors.title ?? r.fieldErrors.topicId ?? r.message);
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Yangi dars" description="Mavzuni va shablonni tanlang — keyin muharrirda to'ldirasiz." className="max-h-[92dvh] max-w-xl overflow-y-auto">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <SelectField
            label="Yo'nalish"
            value={dirId}
            onChange={(e) => {
              const d = directions.find((x) => x.id === e.target.value);
              setDirId(e.target.value);
              setLevelId(d?.levels[0]?.id ?? "");
              setTopicId(d?.levels[0]?.topics[0]?.id ?? "");
            }}
          >
            {directions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Daraja"
            value={levelId}
            onChange={(e) => {
              setLevelId(e.target.value);
              setTopicId(levels.find((l) => l.id === e.target.value)?.topics[0]?.id ?? "");
            }}
          >
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code} · {l.title}
              </option>
            ))}
          </SelectField>
          <SelectField label="Mavzu" value={topicId} onChange={(e) => setTopicId(e.target.value)}>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.ord}. {t.title}
              </option>
            ))}
          </SelectField>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-small font-semibold">Shablon</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {LESSON_TEMPLATES.map((t, i) => {
              const on = template === t.id;
              return (
                <label
                  key={t.id}
                  className={cn(
                    "flex min-h-11 cursor-pointer gap-3 rounded-[14px] p-3 ring-1 ring-inset transition-colors max:rounded-none max:border-2 max:border-fg max:ring-0",
                    on ? "bg-brand-50 ring-2 ring-brand-500 max:bg-brand-300 max:shadow-[3px_3px_0_0_var(--color-fg)]" : "ring-line hover:bg-surface-2",
                  )}
                >
                  <input type="radio" name="lesson-template" className="sr-only" checked={on} onChange={() => setTemplate(t.id)} />
                  <Icon name={TPL_ICON[i % TPL_ICON.length]} size={20} className={on ? "text-brand-700 max:text-fg" : "text-fg-muted"} />
                  <span className="min-w-0">
                    <span className="block text-small font-semibold">{t.label}</span>
                    <span className="mt-0.5 block text-caption leading-snug text-fg-muted">{t.hint}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {canCatalog ? (
          <SelectField label="Kimga" value={scope} onChange={(e) => setScope(e.target.value as "CLASS" | "CATALOG")}>
            <option value="CLASS">Faqat sinflarim (o&apos;quvchilarim)</option>
            <option value="CATALOG">Izlan dasturi (hamma o&apos;quvchilar)</option>
          </SelectField>
        ) : null}

        <Field label="Dars nomi" placeholder="Masalan: Present Simple — kundalik ishlar" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} required />

        <FormAlert>{error}</FormAlert>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Bekor qilish
          </Button>
          <Button type="submit" iconRight="arrow-right" loading={busy} disabled={!topicId || !title.trim()}>
            Yaratish
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
