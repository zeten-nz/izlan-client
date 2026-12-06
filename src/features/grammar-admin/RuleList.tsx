"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { Badge, type BadgeTone } from "@/components/ui-v2";
import { Checkbox } from "@/features/auth/components/fields";
import { ChipGroup, Pager, SearchInput, SelectField } from "@/features/staff/ui";
import { EmptyState, smallBtn } from "@/features/staff/kit";
import { cn } from "@/lib/cn";
import { STATUS_LABEL, type RuleRow } from "./gapi";

const FILTERS = ["ALL", "DRAFT", "IN_REVIEW", "CHANGES_REQUESTED", "APPROVED", "REJECTED"] as const;
type StatusFilter = (typeof FILTERS)[number];
type Sort = "level" | "recent";
const PAGE_SIZE = 15;
const STATUS_TONE: Record<Exclude<StatusFilter, "ALL">, BadgeTone> = { DRAFT: "neutral", IN_REVIEW: "accent", CHANGES_REQUESTED: "danger", APPROVED: "success", REJECTED: "neutral" };
const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2", "N5", "N4", "N3", "N2", "N1"];

type Filters = { q: string; status: StatusFilter; mine: boolean; lang: string; level: string; cat: string; sort: Sort; page: number };

const storageKey = (base: string) => `izlan.grammarList${base}`;

function readFilters(sp: URLSearchParams, mineDefault: boolean): Filters {
  const status = sp.get("status") as StatusFilter | null;
  return {
    q: sp.get("q") ?? "",
    status: status && FILTERS.includes(status) ? status : "ALL",
    mine: sp.has("mine") ? sp.get("mine") === "1" : mineDefault,
    lang: sp.get("lang") ?? "",
    level: sp.get("level") ?? "",
    cat: sp.get("cat") ?? "",
    sort: sp.get("sort") === "recent" ? "recent" : "level",
    page: Math.max(1, Number(sp.get("page")) || 1),
  };
}

/** Filtr URL'da (va sessiyada) saqlanadi: qoidani ochib «← Qoidalar» orqali qaytganda ro'yxat o'sha holatda. */
function writeFilters(f: Filters, base: string, mineDefault: boolean) {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.status !== "ALL") sp.set("status", f.status);
  if (f.mine !== mineDefault) sp.set("mine", f.mine ? "1" : "0");
  if (f.lang) sp.set("lang", f.lang);
  if (f.level) sp.set("level", f.level);
  if (f.cat) sp.set("cat", f.cat);
  if (f.sort !== "level") sp.set("sort", f.sort);
  if (f.page > 1) sp.set("page", String(f.page));
  const qs = sp.toString();
  window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  try {
    sessionStorage.setItem(storageKey(base), qs);
  } catch {
    // saqlab bo'lmasa — faqat URL'da qoladi
  }
}

const levelRank = (r: RuleRow) => {
  const i = r.level?.value ? LEVEL_ORDER.indexOf(r.level.value) : -1;
  return i < 0 ? 99 : i;
};

/**
 * Qoidalar ro'yxati. `base` — /teacher/grammar yoki /admin/grammar. Boshqa muallifniki Teacher uchun faqat o'qish.
 * `categories` — kategoriya ID → o'zbekcha nom (til sozlamalaridan).
 */
export function RuleList({
  rules,
  base,
  role,
  categories = {},
}: {
  rules: RuleRow[];
  base: string;
  role: "TEACHER" | "ADMIN";
  categories?: Record<string, string>;
}) {
  const searchParams = useSearchParams();
  const mineDefault = role === "TEACHER";
  const [f, setF] = useState<Filters>(() => readFilters(new URLSearchParams(searchParams.toString()), mineDefault));
  const update = (patch: Partial<Filters>) => {
    // Har qanday filtr o'zgarsa — birinchi sahifaga
    const next = { ...f, page: 1, ...patch };
    setF(next);
    writeFilters(next, base, mineDefault);
  };

  const langs = useMemo(() => [...new Set(rules.map((r) => r.lang))].sort(), [rules]);
  const pool = useMemo(() => rules.filter((r) => !f.lang || r.lang === f.lang), [rules, f.lang]);
  const levels = useMemo(
    () => [...new Set(pool.map((r) => r.level?.value).filter((x): x is string => Boolean(x)))].sort((a, b) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b)),
    [pool],
  );
  const cats = useMemo(() => [...new Set(pool.map((r) => r.category))].sort((a, b) => (categories[a] ?? a).localeCompare(categories[b] ?? b)), [pool, categories]);

  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const out = rules.filter((r) => {
      if (f.mine && !r.mine) return false;
      if (f.lang && r.lang !== f.lang) return false;
      if (f.level && r.level?.value !== f.level) return false;
      if (f.cat && r.category !== f.cat) return false;
      if (f.status !== "ALL" && !r.revisions.some((v) => v.status === f.status)) return false;
      const hay = `${r.id} ${r.slug} ${categories[r.category] ?? r.category} ${r.revisions.map((v) => v.title).join(" ")}`.toLowerCase();
      return !q || hay.includes(q);
    });
    if (f.sort === "level") {
      return [...out].sort((a, b) => a.lang.localeCompare(b.lang) || levelRank(a) - levelRank(b) || a.id.localeCompare(b.id));
    }
    return out; // server allaqachon oxirgi o'zgarish bo'yicha
  }, [rules, f, categories]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(f.page, pages);
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilter = Boolean(f.q || f.lang || f.level || f.cat || f.status !== "ALL" || f.mine !== mineDefault);

  return (
    <div>
      <section aria-label="Qidiruv va filtr" className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchInput label="Qoidalardan qidirish" className="flex-1" value={f.q} onChange={(e) => update({ q: e.target.value })} placeholder="Sarlavha, slug, kategoriya yoki ID" />
          <Checkbox label="Faqat meniki" checked={f.mine} onChange={(e) => update({ mine: e.target.checked })} className="shrink-0" />
        </div>

        <div className={cn("grid grid-cols-2 gap-3", langs.length > 1 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          {langs.length > 1 ? (
            <SelectField compact label="Til" value={f.lang} onChange={(e) => update({ lang: e.target.value, level: "", cat: "" })}>
              <option value="">Hammasi</option>
              {langs.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </SelectField>
          ) : null}
          <SelectField compact label="Daraja" value={f.level} onChange={(e) => update({ level: e.target.value })}>
            <option value="">Hammasi</option>
            {levels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </SelectField>
          <SelectField compact label="Kategoriya" value={f.cat} onChange={(e) => update({ cat: e.target.value })}>
            <option value="">Hammasi</option>
            {cats.map((c) => (
              <option key={c} value={c}>
                {categories[c] ?? c}
              </option>
            ))}
          </SelectField>
          <SelectField compact label="Tartib" value={f.sort} onChange={(e) => update({ sort: e.target.value as Sort })}>
            <option value="level">Daraja bo&apos;yicha</option>
            <option value="recent">Oxirgi o&apos;zgarish</option>
          </SelectField>
        </div>

        <ChipGroup
          label="Holat bo'yicha filtr"
          value={f.status}
          onChange={(status) => update({ status })}
          options={FILTERS.map((s) => ({ value: s, label: s === "ALL" ? "Hammasi" : STATUS_LABEL[s] }))}
        />

        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <p className="text-small text-fg-muted" aria-live="polite">
            {rows.length === rules.length ? `${rules.length} ta qoida` : `${rules.length} tadan ${rows.length} tasi topildi`}
          </p>
          {hasFilter ? (
            <button type="button" className={smallBtn} onClick={() => update({ q: "", lang: "", level: "", cat: "", status: "ALL", mine: mineDefault })}>
              Filtrni tozalash
            </button>
          ) : null}
        </div>
      </section>

      {rows.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="Qoida topilmadi">
            {f.mine && rules.length > 0 ? "«Faqat meniki» belgisini olib tashlab ko'ring — boshqa mualliflarning qoidalari yashirilgan." : "Filtrlarni o'zgartiring yoki yangi qoida yarating."}
          </EmptyState>
        </div>
      ) : (
        <ul className="mt-2 space-y-3" data-testid="rule-list">
          {visible.map((r) => {
            const v = r.revisions[0];
            return (
              <li key={r.id} className="rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:ring-0">
                <h2 className="break-words text-h2">
                  <Link href={`${base}/${r.id}`} className="hover:underline">
                    {v?.title || r.slug}
                  </Link>
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {r.level?.value ? <Badge tone="brand">{r.level.value}</Badge> : null}
                  {v && <Badge tone={STATUS_TONE[v.status]}>{STATUS_LABEL[v.status]}</Badge>}
                  {r.hidden && <Badge tone="warning">yashirilgan</Badge>}
                  {r.state === "RETIRED" && <Badge>nafaqada</Badge>}
                  {v?.selfApproved && <Badge tone="danger">o&apos;zi tasdiqlagan</Badge>}
                  {!r.mine && role === "TEACHER" && (
                    <Badge icon="lock">faqat o&apos;qish</Badge>
                  )}
                </div>
                <p className="mt-2 break-words text-small text-fg-muted">
                  {categories[r.category] ?? r.category} · {r.id} · {r.lang}/{r.slug} · {v?.authorLabel ?? (r.mine ? "siz" : "ustoz")} · {v?.provenance}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <Pager page={page} pages={pages} onPage={(p) => update({ page: p })} />
    </div>
  );
}

/** Qoida sahifasidan ro'yxatga qaytish: oxirgi filtr (sessiyadan) bilan ochiladi. */
export function BackToRules({ base, children, className }: { base: string; children: ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <Link
      href={base}
      className={className}
      onClick={(e) => {
        let saved: string | null = null;
        try {
          saved = sessionStorage.getItem(storageKey(base));
        } catch {
          // sessiya xotirasi yo'q — filtrsiz ochiladi
        }
        if (!saved) return;
        e.preventDefault();
        router.push(`${base}?${saved}`);
      }}
    >
      {children}
    </Link>
  );
}
