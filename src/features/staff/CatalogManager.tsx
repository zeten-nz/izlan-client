"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { Badge, Button, Sheet } from "@/components/ui-v2";
import { apiGetJson, apiPost, apiSend } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Field, LoadState, inputCls, primaryBtn, smallBtn } from "./kit";
import { ActionMenu, SelectField, useConfirm, type MenuItem } from "./ui";

type Topic = { id: string; ord: number; title: string; lessons: number; publishedLessons: number; questions: number; deleteBlockers: string[] };
type Level = {
  id: string;
  ord: number;
  code: string;
  title: string;
  summary: string;
  canDo: string[];
  vocabHint: string;
  lessons: number;
  questions: number;
  learners: number;
  deleteBlockers: string[];
  topicsReorderBlocker: string | null;
  topics: Topic[];
};
type Direction = {
  id: string;
  slug: string;
  kind: "LANGUAGE" | "SUBJECT";
  title: string;
  description: string;
  active: boolean;
  /** Oylik narx (so'm); null — bepul */
  monthlyPriceUzs: number | null;
  learners: number;
  questions: number;
  placementReady: boolean;
  canActivate: boolean;
  deleteBlockers: string[];
  levelsReorderBlocker: string | null;
  levels: Level[];
};
type Tree = { maxLevels: number; directions: Direction[] };

const KIND = { LANGUAGE: "Til", SUBJECT: "Fan" } as const;

/** Sokin izoh (tartiblash bloklangan, faollashtirish sharti…). */
function Callout({ children }: { children: React.ReactNode }) {
  return (
    <p role="note" className="flex items-start gap-2 rounded-[12px] bg-surface-2 px-3 py-2 text-small text-fg-muted max:rounded-none max:border-2 max:border-fg max:text-fg">
      <Icon name="info" size={16} className="mt-0.5 shrink-0" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/** Ustun: sarlavha (+ qo'shish tugmasi), mobilda orqaga tugmasi. */
function Column({
  title,
  meta,
  action,
  back,
  visible,
  children,
}: {
  title: string;
  meta?: string;
  action?: React.ReactNode;
  back?: { label: string; onClick: () => void };
  /** Mobilda shu qadam ko'rinadimi (desktopda doim ko'rinadi) */
  visible: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cn(
        "min-w-0 flex-col rounded-card bg-surface p-3 shadow-card ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:ring-0 lg:flex",
        visible ? "flex" : "hidden",
      )}
    >
      {back ? (
        <button
          type="button"
          onClick={back.onClick}
          className="-ml-1 mb-1 inline-flex min-h-11 items-center gap-1 self-start rounded-[12px] px-2 text-small font-semibold text-fg-muted hover:bg-surface-2 hover:text-fg max:rounded-none lg:hidden"
        >
          <Icon name="chevron-left" size={18} />
          {back.label}
        </button>
      ) : null}
      <header className="mb-2 flex min-h-11 items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <h2 className="text-h3 font-bold">{title}</h2>
          {meta ? <p className="truncate text-caption text-fg-muted">{meta}</p> : null}
        </div>
        {action}
      </header>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

/** Tanlanadigan qator: nom + izoh, o'ngda 44px ↑↓ va "⋯" menyu. */
function Row({
  title,
  sub,
  selected,
  onSelect,
  index,
  count,
  moveBlocked,
  onMove,
  menu,
  testId,
  lead,
  lockedOrder,
}: {
  title: string;
  sub: React.ReactNode;
  selected?: boolean;
  onSelect?: () => void;
  index: number;
  count: number;
  moveBlocked: string | null;
  onMove: (d: -1 | 1) => void;
  menu: MenuItem[];
  testId?: string;
  lead?: React.ReactNode;
  /** Tartib server qoidasi bilan qulflangan */
  lockedOrder?: boolean;
}) {
  const mv = "inline-grid size-11 place-items-center rounded-[10px] text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg disabled:pointer-events-none disabled:opacity-30 max:rounded-none max:text-fg";
  const body = (
    <>
      {lead}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 break-words text-body font-semibold leading-snug">{title}</span>
        <span className="mt-0.5 block text-small leading-snug text-fg-muted">{sub}</span>
      </span>
    </>
  );
  return (
    <li
      className={cn(
        "flex items-center gap-1 rounded-[14px] pr-1 transition-colors max:rounded-none max:border-2",
        selected ? "bg-brand-50 ring-2 ring-inset ring-brand-500 max:border-fg max:bg-brand-300 max:ring-0" : "bg-surface-2/60 hover:bg-surface-2 max:border-fg max:bg-surface",
      )}
    >
      {onSelect ? (
        <button type="button" onClick={onSelect} aria-current={selected || undefined} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left" data-testid={testId}>
          {body}
          <Icon name="chevron-right" size={18} className="shrink-0 text-fg-subtle lg:hidden" />
        </button>
      ) : (
        <div className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3 py-2" data-testid={testId}>
          {body}
        </div>
      )}
      {/* Tartiblash butunlay taqiqlangan bo'lsa (o'quvchi izi) — strelkalar yo'q, sababi ustun tepasidagi izohda */}
      {count > 1 && !lockedOrder ? (
        <span className="flex shrink-0" title={moveBlocked ?? undefined}>
          <button type="button" className={mv} disabled={!!moveBlocked || index === 0} onClick={() => onMove(-1)} aria-label={`${title}: yuqoriga`}>
            <Icon name="arrow-up" size={18} />
          </button>
          <button type="button" className={mv} disabled={!!moveBlocked || index === count - 1} onClick={() => onMove(1)} aria-label={`${title}: pastga`}>
            <Icon name="arrow-down" size={18} />
          </button>
        </span>
      ) : null}
      <ActionMenu label={`${title}: amallar`} items={menu} />
    </li>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="px-1 py-3 text-small text-fg-muted">{children}</p>;

// ───────────── Formalar ─────────────

function FormActions({ busy, disabled, submitLabel, onCancel }: { busy: boolean; disabled: boolean; submitLabel: string; onCancel: () => void }) {
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <button type="submit" className={primaryBtn} disabled={busy || disabled}>
        {busy ? <Icon name="spinner" size={20} className="animate-spin" /> : null}
        {submitLabel}
      </button>
      <button type="button" className={smallBtn} onClick={onCancel}>
        Bekor qilish
      </button>
    </div>
  );
}

function DirectionForm({
  initial,
  onSubmit,
  onCancel,
  busy,
}: {
  initial?: Direction;
  onSubmit: (v: { title: string; kind: "LANGUAGE" | "SUBJECT"; description: string; monthlyPriceUzs: number | null }) => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [price, setPrice] = useState(initial?.monthlyPriceUzs ? String(initial.monthlyPriceUzs) : "");
  const [kind, setKind] = useState<"LANGUAGE" | "SUBJECT">(initial?.kind ?? "SUBJECT");
  const [description, setDescription] = useState(initial?.description ?? "");
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const n = Number(price.replace(/\s/g, ""));
        onSubmit({ title, kind, description, monthlyPriceUzs: price.trim() && Number.isFinite(n) && n > 0 ? Math.round(n) : null });
      }}
    >
      <Field label="Yo'nalish nomi *">
        <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} autoFocus required placeholder="Masalan: Tarix" />
      </Field>
      {!initial ? (
        <SelectField label="Turi" value={kind} onChange={(e) => setKind(e.target.value as "LANGUAGE" | "SUBJECT")}>
          <option value="SUBJECT">Fan</option>
          <option value="LANGUAGE">Til</option>
        </SelectField>
      ) : null}
      <Field label="Qisqa tavsif">
        <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} />
      </Field>
      {initial ? (
        <Field label="Oylik narx (so'm)" hint="Bo'sh yoki 0 — kurs bepul. Narx qo'yilsa har darajaning 1-mavzusidan keyingilari faqat sotib olganlarga ochiladi.">
          <input className={cn(inputCls, "tabular-nums")} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d\s]/g, ""))} placeholder="Masalan: 29000" />
        </Field>
      ) : null}
      {!initial ? <Callout>Yangi yo&apos;nalish «Tez orada» holatida yaratiladi. Daraja va mavzu qo&apos;shgach faollashtirasiz.</Callout> : null}
      <FormActions busy={busy} disabled={!title.trim()} submitLabel={initial ? "Saqlash" : "Yo'nalish yaratish"} onCancel={onCancel} />
    </form>
  );
}

function LevelForm({
  initial,
  onSubmit,
  onCancel,
  busy,
}: {
  initial?: Level;
  onSubmit: (v: { code: string; title: string; summary: string; canDo: string[]; vocabHint: string }) => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [canDo, setCanDo] = useState((initial?.canDo ?? []).join("\n"));
  const [vocabHint, setVocabHint] = useState(initial?.vocabHint ?? "");
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ code, title, summary, canDo: canDo.split("\n"), vocabHint });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
        <Field label="Kod *" hint="A1, 5-sinf…">
          <input className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} maxLength={12} autoFocus required />
        </Field>
        <Field label="Daraja nomi *">
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} required />
        </Field>
      </div>
      <Field label="Qisqa tavsif">
        <textarea className={inputCls} rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={300} />
      </Field>
      <Field label="Bu darajada nimalarni qila oladi (har qatorda bittadan)">
        <textarea className={inputCls} rows={3} value={canDo} onChange={(e) => setCanDo(e.target.value)} />
      </Field>
      <Field label="Lug'at / atamalar izohi">
        <input className={inputCls} value={vocabHint} onChange={(e) => setVocabHint(e.target.value)} maxLength={200} />
      </Field>
      <FormActions busy={busy} disabled={!code.trim() || !title.trim()} submitLabel={initial ? "Saqlash" : "Daraja qo'shish"} onCancel={onCancel} />
    </form>
  );
}

function TitleForm({ initial, label, onSubmit, onCancel, busy, submitLabel }: { initial?: string; label: string; onSubmit: (title: string) => void; onCancel: () => void; busy: boolean; submitLabel: string }) {
  const [title, setTitle] = useState(initial ?? "");
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(title);
      }}
    >
      <Field label={label}>
        <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} autoFocus required />
      </Field>
      <FormActions busy={busy} disabled={!title.trim()} submitLabel={submitLabel} onCancel={onCancel} />
    </form>
  );
}

// ───────────── Asosiy komponent ─────────────

type Editing = { kind: "dir-new" } | { kind: "dir-edit" } | { kind: "level-new" } | { kind: "level-edit" } | { kind: "topic-new" } | { kind: "topic-edit"; id: string } | null;

const SHEET_TITLE: Record<NonNullable<Editing>["kind"], string> = {
  "dir-new": "Yangi yo'nalish",
  "dir-edit": "Yo'nalishni tahrirlash",
  "level-new": "Yangi daraja",
  "level-edit": "Darajani tahrirlash",
  "topic-new": "Yangi mavzu",
  "topic-edit": "Mavzuni tahrirlash",
};

/**
 * Ta'lim tuzilmasi (docs/ustoz-admin U5.4): desktopda 3 ustunli master–detail (Yo'nalish → Daraja → Mavzu), mobilda
 * bosqichma-bosqich (orqaga tugmasi bilan). Tahrirlash — varaqda, amallar "⋯" menyuda, tartib — 44px ↑↓.
 * Biznes qoidalari server tomonda: o'quvchi izi bor elementni o'chirib/tartibini o'zgartirib bo'lmaydi.
 */
export function CatalogManager() {
  const [tree, setTree] = useState<Tree | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const [dirId, setDirId] = useState("");
  const [levelId, setLevelId] = useState("");
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [editing, setEditing] = useState<Editing>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [blockedFor, setBlockedFor] = useState<string[] | null>(null);
  const [ask, confirmDialog] = useConfirm();

  const [nonce, setNonce] = useState(0);
  const load = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const r = await apiGetJson<Tree>("/admin/catalog");
      if (cancelled) return;
      if (!r.ok) {
        setLoadError(r.message);
        setStatus("error");
        return;
      }
      setTree(r.data);
      setStatus("ready");
    })();
    return () => {
      cancelled = true;
    };
  }, [nonce]);

  const dir = useMemo(() => tree?.directions.find((d) => d.id === dirId) ?? tree?.directions[0] ?? null, [tree, dirId]);
  const level = useMemo(() => dir?.levels.find((l) => l.id === levelId) ?? dir?.levels[0] ?? null, [dir, levelId]);

  /** Bitta amalni bajaradi: band, xato/muvaffaqiyat xabari, so'ng daraxtni yangilaydi. */
  const run = async (fn: () => Promise<{ ok: boolean; message?: string; data?: unknown }>, success: string, after?: (data: unknown) => void) => {
    setBusy(true);
    setError("");
    setBlockedFor(null);
    const r = await fn();
    setBusy(false);
    if (!r.ok) {
      setError(r.message ?? "Amalni bajarib bo'lmadi");
      return false;
    }
    toast.success(success);
    setEditing(null);
    load();
    after?.(r.data);
    return true;
  };

  const C = "/admin/catalog";

  if (status !== "ready" || !tree) {
    return (
      <LoadState
        status={status === "ready" ? "error" : status}
        error={loadError || "Ma'lumotni yuklab bo'lmadi"}
        onRetry={() => {
          setStatus("loading");
          load();
        }}
      />
    );
  }

  const moveIds = (ids: string[], index: number, d: -1 | 1) => {
    const next = [...ids];
    [next[index], next[index + d]] = [next[index + d], next[index]];
    return next;
  };

  /** O'chirish: to'siq bo'lsa — sababi ko'rsatiladi; bo'lmasa — tasdiq oynasi. */
  const askDelete = async (blockers: string[], what: string, title: string, doDelete: () => void) => {
    if (blockers.length) {
      setError("");
      setBlockedFor([`${what} hozir o'chirib bo'lmaydi:`, ...blockers]);
      return;
    }
    if (await ask({ title, text: "Bu amalni ortga qaytarib bo'lmaydi.", confirm: "O'chirish", danger: true })) doDelete();
  };

  const busyMsg = busy ? "Kuting…" : null;
  const sheetOpen = !!editing;

  return (
    <div className="space-y-4" data-testid="catalog">
      {confirmDialog}
      <div aria-live="polite" className="space-y-2 empty:hidden">
        {error ? (
          <div role="alert" className="flex items-start gap-2 rounded-[14px] bg-tint-rose p-3 text-small font-semibold text-ink-rose max:rounded-none max:border-2 max:border-fg">
            <span className="min-w-0 flex-1">{error}</span>
            <button type="button" className="-m-2 inline-grid size-11 shrink-0 place-items-center" aria-label="Yopish" onClick={() => setError("")}>
              <Icon name="close" size={18} />
            </button>
          </div>
        ) : null}
        {blockedFor ? (
          <div role="alert" className="flex items-start gap-2 rounded-[14px] bg-tint-sun p-3 text-small text-ink-sun max:rounded-none max:border-2 max:border-fg">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{blockedFor[0]}</p>
              <ul className="mt-1 list-disc pl-5">
                {blockedFor.slice(1).map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
            <button type="button" className="-m-2 inline-grid size-11 shrink-0 place-items-center" aria-label="Yopish" onClick={() => setBlockedFor(null)}>
              <Icon name="close" size={18} />
            </button>
          </div>
        ) : null}
      </div>

      <Sheet open={sheetOpen} onOpenChange={(o) => !o && setEditing(null)} title={editing ? SHEET_TITLE[editing.kind] : ""}>
        {editing?.kind === "dir-new" ? (
          <DirectionForm
            busy={busy}
            onCancel={() => setEditing(null)}
            onSubmit={(v) =>
              run(() => apiPost<{ id: string }>(`${C}/directions`, { title: v.title, kind: v.kind, description: v.description }), "Yo'nalish yaratildi", (d) => {
                setDirId((d as { id: string }).id);
                setLevelId("");
                setStep(1);
              })
            }
          />
        ) : null}
        {editing?.kind === "dir-edit" && dir ? (
          <DirectionForm
            initial={dir}
            busy={busy}
            onCancel={() => setEditing(null)}
            onSubmit={(v) =>
              run(() => apiSend("PATCH", `${C}/directions/${dir.id}`, { title: v.title, description: v.description, monthlyPriceUzs: v.monthlyPriceUzs }), "O'zgarishlar saqlandi")
            }
          />
        ) : null}
        {editing?.kind === "level-new" && dir ? (
          <LevelForm
            busy={busy}
            onCancel={() => setEditing(null)}
            onSubmit={(v) =>
              run(() => apiPost<{ id: string }>(`${C}/directions/${dir.id}/levels`, v), "Daraja qo'shildi (oxiriga)", (d) => {
                setLevelId((d as { id: string }).id);
                setStep(2);
              })
            }
          />
        ) : null}
        {editing?.kind === "level-edit" && level ? (
          <LevelForm initial={level} busy={busy} onCancel={() => setEditing(null)} onSubmit={(v) => run(() => apiSend("PATCH", `${C}/levels/${level.id}`, v), "O'zgarishlar saqlandi")} />
        ) : null}
        {editing?.kind === "topic-new" && level ? (
          <TitleForm
            label="Mavzu nomi *"
            submitLabel="Mavzu qo'shish"
            busy={busy}
            onCancel={() => setEditing(null)}
            onSubmit={(t) => run(() => apiPost(`${C}/levels/${level.id}/topics`, { title: t }), "Mavzu qo'shildi (oxiriga)")}
          />
        ) : null}
        {editing?.kind === "topic-edit" && level
          ? (() => {
              const t = level.topics.find((x) => x.id === editing.id);
              return t ? (
                <TitleForm
                  initial={t.title}
                  label="Mavzu nomi *"
                  submitLabel="Saqlash"
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSubmit={(title) => run(() => apiSend("PATCH", `${C}/topics/${t.id}`, { title }), "O'zgarishlar saqlandi")}
                />
              ) : null;
            })()
          : null}
      </Sheet>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        {/* ───── Yo'nalishlar ───── */}
        <Column
          title="Yo'nalishlar"
          meta={`${tree.directions.length} ta · fan yoki til`}
          visible={step === 0}
          action={
            <Button size="sm" variant="secondary" iconLeft="plus" onClick={() => setEditing({ kind: "dir-new" })} data-testid="dir-add">
              Yo&apos;nalish
            </Button>
          }
        >
          {tree.directions.length === 0 ? <Empty>Hozircha yo&apos;nalish yo&apos;q.</Empty> : null}
          <ul className="space-y-1.5">
            {tree.directions.map((d, i) => (
              <Row
                key={d.id}
                title={d.title}
                sub={
                  <>
                    {KIND[d.kind]} · {d.levels.length} daraja{d.learners ? ` · ${d.learners} o'quvchi` : ""}
                  </>
                }
                lead={<span className={cn("size-2.5 shrink-0 rounded-full max:rounded-none", d.active ? "bg-success" : "bg-line-strong")} aria-label={d.active ? "Faol" : "Tez orada"} />}
                selected={d.id === dir?.id}
                onSelect={() => {
                  setDirId(d.id);
                  setLevelId("");
                  setStep(1);
                }}
                testId={`dir-${d.slug}`}
                index={i}
                count={tree.directions.length}
                moveBlocked={busyMsg}
                onMove={(m) => run(() => apiPost(`${C}/directions/reorder`, { ids: moveIds(tree.directions.map((x) => x.id), i, m) }), "Tartib saqlandi")}
                menu={[
                  {
                    label: "Tahrirlash",
                    icon: "edit",
                    onSelect: () => {
                      setDirId(d.id);
                      setEditing({ kind: "dir-edit" });
                    },
                  },
                  {
                    label: d.active ? "Faolsizlantirish" : "Faollashtirish",
                    icon: d.active ? "unpublish" : "check",
                    disabled: busy || (!d.active && !d.canActivate),
                    testId: "dir-toggle",
                    onSelect: () =>
                      void run(() => apiSend("PATCH", `${C}/directions/${d.id}`, { active: !d.active }), d.active ? "Yo'nalish «Tez orada» holatiga o'tdi" : "Yo'nalish faollashtirildi"),
                  },
                  "separator",
                  {
                    label: "O'chirish",
                    icon: "trash",
                    danger: true,
                    onSelect: () =>
                      void askDelete(d.deleteBlockers, `«${d.title}» yo'nalishini`, `«${d.title}» yo'nalishi o'chirilsinmi?`, () =>
                        void run(() => apiSend("DELETE", `${C}/directions/${d.id}`), "Yo'nalish o'chirildi", () => {
                          setDirId("");
                          setLevelId("");
                        }),
                      ),
                  },
                ]}
              />
            ))}
          </ul>
          {dir ? (
            <div className="space-y-2 border-t border-line px-1 pt-3 max:border-t-2 max:border-fg" data-testid="dir-detail">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-body font-semibold">{dir.title}</p>
                <Badge tone={dir.active ? "success" : "neutral"}>{dir.active ? "Faol" : "Tez orada"}</Badge>
              </div>
              {dir.description ? <p className="text-small text-fg-muted">{dir.description}</p> : null}
              <p className="text-small text-fg-muted">
                Narx:{" "}
                <span className="font-semibold text-fg tabular-nums">{dir.monthlyPriceUzs ? `${dir.monthlyPriceUzs.toLocaleString("ru-RU")} so'm / 30 kun` : "bepul"}</span>
              </p>
              {!dir.canActivate && !dir.active ? <Callout>Faollashtirish uchun avval kamida bitta daraja qo&apos;shing.</Callout> : null}
              {dir.active && !dir.placementReady ? (
                <Callout>Bu yo&apos;nalishda daraja aniqlash testi savollari yo&apos;q: o&apos;quvchilar faqat «0 dan boshlash» ni tanlay oladi.</Callout>
              ) : null}
            </div>
          ) : null}
        </Column>

        {/* ───── Darajalar ───── */}
        <Column
          title="Darajalar"
          meta={dir ? `${dir.title} · ${dir.levels.length} / ${tree.maxLevels}` : "Yo'nalish tanlang"}
          visible={step === 1}
          back={{ label: "Yo'nalishlar", onClick: () => setStep(0) }}
          action={
            dir ? (
              <Button
                size="sm"
                variant="secondary"
                iconLeft="plus"
                disabled={dir.levels.length >= tree.maxLevels}
                title={dir.levels.length >= tree.maxLevels ? `Hozircha ${tree.maxLevels} tadan ortiq daraja bo'lmaydi` : undefined}
                onClick={() => setEditing({ kind: "level-new" })}
                data-testid="level-add"
              >
                Daraja
              </Button>
            ) : null
          }
        >
          {!dir ? <Empty>Avval yo&apos;nalishni tanlang yoki yarating.</Empty> : null}
          {dir && dir.levels.length === 0 ? <Empty>Bu yo&apos;nalishda daraja yo&apos;q. «Daraja» tugmasi bilan qo&apos;shing.</Empty> : null}
          {dir && dir.levelsReorderBlocker && dir.levels.length > 1 ? <Callout>Tartiblash o&apos;chirilgan: {dir.levelsReorderBlocker}</Callout> : null}
          <ul className="space-y-1.5">
            {dir?.levels.map((l, i) => (
              <Row
                key={l.id}
                title={`${l.code} · ${l.title}`}
                sub={
                  <>
                    {l.topics.length} mavzu · {l.lessons} dars
                  </>
                }
                lead={
                  <span className="inline-grid size-8 shrink-0 place-items-center rounded-[8px] bg-surface text-caption font-bold tabular-nums ring-1 ring-inset ring-line max:rounded-none max:ring-2 max:ring-fg">
                    {l.ord}
                  </span>
                }
                selected={l.id === level?.id}
                onSelect={() => {
                  setLevelId(l.id);
                  setStep(2);
                }}
                testId={`level-${l.code}`}
                index={i}
                count={dir.levels.length}
                moveBlocked={busyMsg ?? dir.levelsReorderBlocker}
                lockedOrder={!!dir.levelsReorderBlocker}
                onMove={(m) => run(() => apiPost(`${C}/directions/${dir.id}/levels/reorder`, { ids: moveIds(dir.levels.map((x) => x.id), i, m) }), "Darajalar tartibi saqlandi")}
                menu={[
                  {
                    label: "Tahrirlash",
                    icon: "edit",
                    onSelect: () => {
                      setLevelId(l.id);
                      setEditing({ kind: "level-edit" });
                    },
                  },
                  "separator",
                  {
                    label: "O'chirish",
                    icon: "trash",
                    danger: true,
                    onSelect: () =>
                      void askDelete(l.deleteBlockers, `«${l.code}» darajasini`, `«${l.code}» darajasi o'chirilsinmi?`, () =>
                        void run(() => apiSend("DELETE", `${C}/levels/${l.id}`), "Daraja o'chirildi", () => setLevelId("")),
                      ),
                  },
                ]}
              />
            ))}
          </ul>
          {level?.summary ? <p className="border-t border-line px-1 pt-3 text-small text-fg-muted max:border-t-2 max:border-fg">{level.summary}</p> : null}
        </Column>

        {/* ───── Mavzular ───── */}
        <Column
          title="Mavzular"
          meta={level ? `${level.code} · ${level.title} · ${level.topics.length} ta` : "Daraja tanlang"}
          visible={step === 2}
          back={{ label: dir ? `${dir.title}: darajalar` : "Darajalar", onClick: () => setStep(1) }}
          action={
            level ? (
              <Button size="sm" variant="secondary" iconLeft="plus" onClick={() => setEditing({ kind: "topic-new" })} data-testid="topic-add">
                Mavzu
              </Button>
            ) : null
          }
        >
          {!level ? <Empty>Avval darajani tanlang yoki qo&apos;shing.</Empty> : null}
          {level && level.topics.length === 0 ? <Empty>Bu darajada mavzu yo&apos;q.</Empty> : null}
          {level && level.topicsReorderBlocker && level.topics.length > 1 ? <Callout>Tartiblash o&apos;chirilgan: {level.topicsReorderBlocker}</Callout> : null}
          <ol className="space-y-1.5">
            {level?.topics.map((t, i) => (
              <Row
                key={t.id}
                title={t.title}
                sub={
                  <>
                    {t.lessons} dars{t.publishedLessons !== t.lessons ? ` (${t.publishedLessons} nashr)` : ""}
                    {t.questions ? ` · ${t.questions} savol` : ""}
                  </>
                }
                lead={
                  <span className="inline-grid size-8 shrink-0 place-items-center rounded-[8px] bg-surface text-caption font-bold tabular-nums ring-1 ring-inset ring-line max:rounded-none max:ring-2 max:ring-fg">
                    {t.ord}
                  </span>
                }
                index={i}
                count={level.topics.length}
                moveBlocked={busyMsg ?? level.topicsReorderBlocker}
                lockedOrder={!!level.topicsReorderBlocker}
                onMove={(m) => run(() => apiPost(`${C}/levels/${level.id}/topics/reorder`, { ids: moveIds(level.topics.map((x) => x.id), i, m) }), "Mavzular tartibi saqlandi")}
                menu={[
                  { label: "Tahrirlash", icon: "edit", onSelect: () => setEditing({ kind: "topic-edit", id: t.id }) },
                  "separator",
                  {
                    label: "O'chirish",
                    icon: "trash",
                    danger: true,
                    onSelect: () =>
                      void askDelete(t.deleteBlockers, `«${t.title}» mavzusini`, `«${t.title}» mavzusi o'chirilsinmi?`, () =>
                        void run(() => apiSend("DELETE", `${C}/topics/${t.id}`), "Mavzu o'chirildi"),
                      ),
                  },
                ]}
              />
            ))}
          </ol>
        </Column>
      </div>
    </div>
  );
}
