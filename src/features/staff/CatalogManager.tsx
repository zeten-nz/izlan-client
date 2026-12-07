"use client";

import { useTranslations } from "next-intl";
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
  const t = useTranslations("staff.admin.catalog");
  const tc = useTranslations("staff.common");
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
          <button type="button" className={mv} disabled={!!moveBlocked || index === 0} onClick={() => onMove(-1)} aria-label={t("up", { name: title })}>
            <Icon name="arrow-up" size={18} />
          </button>
          <button type="button" className={mv} disabled={!!moveBlocked || index === count - 1} onClick={() => onMove(1)} aria-label={t("down", { name: title })}>
            <Icon name="arrow-down" size={18} />
          </button>
        </span>
      ) : null}
      <ActionMenu label={tc("actions", { name: title })} items={menu} />
    </li>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="px-1 py-3 text-small text-fg-muted">{children}</p>;

// ───────────── Formalar ─────────────

function FormActions({ busy, disabled, submitLabel, onCancel }: { busy: boolean; disabled: boolean; submitLabel: string; onCancel: () => void }) {
  const tc = useTranslations("staff.common");
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <button type="submit" className={primaryBtn} disabled={busy || disabled}>
        {busy ? <Icon name="spinner" size={20} className="animate-spin" /> : null}
        {submitLabel}
      </button>
      <button type="button" className={smallBtn} onClick={onCancel}>
        {tc("cancel")}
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
  const t = useTranslations("staff.admin.catalog");
  const tc = useTranslations("staff.common");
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
      <Field label={t("dir.fName")}>
        <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} autoFocus required placeholder={t("dir.fNamePh")} />
      </Field>
      {!initial ? (
        <SelectField label={t("dir.fKind")} value={kind} onChange={(e) => setKind(e.target.value as "LANGUAGE" | "SUBJECT")}>
          <option value="SUBJECT">{t("kind.SUBJECT")}</option>
          <option value="LANGUAGE">{t("kind.LANGUAGE")}</option>
        </SelectField>
      ) : null}
      <Field label={t("dir.fDesc")}>
        <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} />
      </Field>
      {initial ? (
        <Field label={t("dir.fPrice")} hint={t("dir.fPriceHint")}>
          <input className={cn(inputCls, "tabular-nums")} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d\s]/g, ""))} placeholder={t("dir.fPricePh")} />
        </Field>
      ) : null}
      {!initial ? <Callout>{t("dir.fNewNote")}</Callout> : null}
      <FormActions busy={busy} disabled={!title.trim()} submitLabel={initial ? tc("save") : t("dir.fCreate")} onCancel={onCancel} />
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
  const t = useTranslations("staff.admin.catalog.level");
  const tc = useTranslations("staff.common");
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
        <Field label={t("fCode")} hint={t("fCodeHint")}>
          <input className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} maxLength={12} autoFocus required />
        </Field>
        <Field label={t("fName")}>
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} required />
        </Field>
      </div>
      <Field label={t("fSummary")}>
        <textarea className={inputCls} rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={300} />
      </Field>
      <Field label={t("fCanDo")}>
        <textarea className={inputCls} rows={3} value={canDo} onChange={(e) => setCanDo(e.target.value)} />
      </Field>
      <Field label={t("fVocab")}>
        <input className={inputCls} value={vocabHint} onChange={(e) => setVocabHint(e.target.value)} maxLength={200} />
      </Field>
      <FormActions busy={busy} disabled={!code.trim() || !title.trim()} submitLabel={initial ? tc("save") : t("fCreate")} onCancel={onCancel} />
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


/**
 * Ta'lim tuzilmasi (docs/ustoz-admin U5.4): desktopda 3 ustunli master–detail (Yo'nalish → Daraja → Mavzu), mobilda
 * bosqichma-bosqich (orqaga tugmasi bilan). Tahrirlash — varaqda, amallar "⋯" menyuda, tartib — 44px ↑↓.
 * Biznes qoidalari server tomonda: o'quvchi izi bor elementni o'chirib/tartibini o'zgartirib bo'lmaydi.
 */
export function CatalogManager() {
  const t = useTranslations("staff.admin.catalog");
  const tc = useTranslations("staff.common");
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
      setError(r.message ?? t("actionFailed"));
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
        error={loadError || t("loadFail")}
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
  const askDelete = async (blockers: string[], blockedTitle: string, title: string, doDelete: () => void) => {
    if (blockers.length) {
      setError("");
      setBlockedFor([blockedTitle, ...blockers]);
      return;
    }
    if (await ask({ title, text: tc("irreversible"), confirm: t("delete"), danger: true })) doDelete();
  };

  const busyMsg = busy ? tc("wait") : null;
  const sheetOpen = !!editing;

  return (
    <div className="space-y-4" data-testid="catalog">
      {confirmDialog}
      <div aria-live="polite" className="space-y-2 empty:hidden">
        {error ? (
          <div role="alert" className="flex items-start gap-2 rounded-[14px] bg-tint-rose p-3 text-small font-semibold text-ink-rose max:rounded-none max:border-2 max:border-fg">
            <span className="min-w-0 flex-1">{error}</span>
            <button type="button" className="-m-2 inline-grid size-11 shrink-0 place-items-center" aria-label={tc("close")} onClick={() => setError("")}>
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
            <button type="button" className="-m-2 inline-grid size-11 shrink-0 place-items-center" aria-label={tc("close")} onClick={() => setBlockedFor(null)}>
              <Icon name="close" size={18} />
            </button>
          </div>
        ) : null}
      </div>

      <Sheet open={sheetOpen} onOpenChange={(o) => !o && setEditing(null)} title={editing ? t(`sheet.${editing.kind}`) : ""}>
        {editing?.kind === "dir-new" ? (
          <DirectionForm
            busy={busy}
            onCancel={() => setEditing(null)}
            onSubmit={(v) =>
              run(() => apiPost<{ id: string }>(`${C}/directions`, { title: v.title, kind: v.kind, description: v.description }), t("dir.created"), (d) => {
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
              run(() => apiSend("PATCH", `${C}/directions/${dir.id}`, { title: v.title, description: v.description, monthlyPriceUzs: v.monthlyPriceUzs }), t("changesSaved"))
            }
          />
        ) : null}
        {editing?.kind === "level-new" && dir ? (
          <LevelForm
            busy={busy}
            onCancel={() => setEditing(null)}
            onSubmit={(v) =>
              run(() => apiPost<{ id: string }>(`${C}/directions/${dir.id}/levels`, v), t("level.created"), (d) => {
                setLevelId((d as { id: string }).id);
                setStep(2);
              })
            }
          />
        ) : null}
        {editing?.kind === "level-edit" && level ? (
          <LevelForm initial={level} busy={busy} onCancel={() => setEditing(null)} onSubmit={(v) => run(() => apiSend("PATCH", `${C}/levels/${level.id}`, v), t("changesSaved"))} />
        ) : null}
        {editing?.kind === "topic-new" && level ? (
          <TitleForm
            label={t("topic.fName")}
            submitLabel={t("topic.fCreate")}
            busy={busy}
            onCancel={() => setEditing(null)}
            onSubmit={(title) => run(() => apiPost(`${C}/levels/${level.id}/topics`, { title }), t("topic.created"))}
          />
        ) : null}
        {editing?.kind === "topic-edit" && level
          ? (() => {
              const tp = level.topics.find((x) => x.id === editing.id);
              return tp ? (
                <TitleForm
                  initial={tp.title}
                  label={t("topic.fName")}
                  submitLabel={tc("save")}
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSubmit={(title) => run(() => apiSend("PATCH", `${C}/topics/${tp.id}`, { title }), t("changesSaved"))}
                />
              ) : null;
            })()
          : null}
      </Sheet>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        {/* ───── Yo'nalishlar ───── */}
        <Column
          title={t("dir.column")}
          meta={t("dir.meta", { n: tree.directions.length })}
          visible={step === 0}
          action={
            <Button size="sm" variant="secondary" iconLeft="plus" onClick={() => setEditing({ kind: "dir-new" })} data-testid="dir-add">
              {t("dir.add")}
            </Button>
          }
        >
          {tree.directions.length === 0 ? <Empty>{t("dir.empty")}</Empty> : null}
          <ul className="space-y-1.5">
            {tree.directions.map((d, i) => (
              <Row
                key={d.id}
                title={d.title}
                sub={
                  d.learners
                    ? t("dir.subLearners", { kind: t(`kind.${d.kind}`), levels: d.levels.length, learners: d.learners })
                    : t("dir.sub", { kind: t(`kind.${d.kind}`), levels: d.levels.length })
                }
                lead={<span className={cn("size-2.5 shrink-0 rounded-full max:rounded-none", d.active ? "bg-success" : "bg-line-strong")} aria-label={d.active ? t("active") : t("soon")} />}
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
                onMove={(m) => run(() => apiPost(`${C}/directions/reorder`, { ids: moveIds(tree.directions.map((x) => x.id), i, m) }), t("dir.reordered"))}
                menu={[
                  {
                    label: tc("edit"),
                    icon: "edit",
                    onSelect: () => {
                      setDirId(d.id);
                      setEditing({ kind: "dir-edit" });
                    },
                  },
                  {
                    label: d.active ? t("deactivate") : t("activate"),
                    icon: d.active ? "unpublish" : "check",
                    disabled: busy || (!d.active && !d.canActivate),
                    testId: "dir-toggle",
                    onSelect: () =>
                      void run(() => apiSend("PATCH", `${C}/directions/${d.id}`, { active: !d.active }), d.active ? t("dir.deactivated") : t("dir.activated")),
                  },
                  "separator",
                  {
                    label: t("delete"),
                    icon: "trash",
                    danger: true,
                    onSelect: () =>
                      void askDelete(d.deleteBlockers, t("dir.blocked", { name: d.title }), t("dir.confirmDelete", { name: d.title }), () =>
                        void run(() => apiSend("DELETE", `${C}/directions/${d.id}`), t("dir.deleted"), () => {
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
                <Badge tone={dir.active ? "success" : "neutral"}>{dir.active ? t("active") : t("soon")}</Badge>
              </div>
              {dir.description ? <p className="text-small text-fg-muted">{dir.description}</p> : null}
              <p className="text-small text-fg-muted">
                {t("dir.price")}{" "}
                <span className="font-semibold text-fg tabular-nums">{dir.monthlyPriceUzs ? t("dir.priceValue", { sum: dir.monthlyPriceUzs.toLocaleString("ru-RU") }) : t("dir.free")}</span>
              </p>
              {!dir.canActivate && !dir.active ? <Callout>{t("dir.needLevel")}</Callout> : null}
              {dir.active && !dir.placementReady ? (
                <Callout>{t("dir.noPlacement")}</Callout>
              ) : null}
            </div>
          ) : null}
        </Column>

        {/* ───── Darajalar ───── */}
        <Column
          title={t("level.column")}
          meta={dir ? t("level.meta", { dir: dir.title, n: dir.levels.length, max: tree.maxLevels }) : t("level.pickDir")}
          visible={step === 1}
          back={{ label: t("dir.column"), onClick: () => setStep(0) }}
          action={
            dir ? (
              <Button
                size="sm"
                variant="secondary"
                iconLeft="plus"
                disabled={dir.levels.length >= tree.maxLevels}
                title={dir.levels.length >= tree.maxLevels ? t("level.max", { max: tree.maxLevels }) : undefined}
                onClick={() => setEditing({ kind: "level-new" })}
                data-testid="level-add"
              >
                {t("level.add")}
              </Button>
            ) : null
          }
        >
          {!dir ? <Empty>{t("level.noDir")}</Empty> : null}
          {dir && dir.levels.length === 0 ? <Empty>{t("level.empty")}</Empty> : null}
          {dir && dir.levelsReorderBlocker && dir.levels.length > 1 ? <Callout>{t("reorderLocked", { reason: dir.levelsReorderBlocker })}</Callout> : null}
          <ul className="space-y-1.5">
            {dir?.levels.map((l, i) => (
              <Row
                key={l.id}
                title={`${l.code} · ${l.title}`}
                sub={t("level.sub", { topics: l.topics.length, lessons: l.lessons })}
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
                onMove={(m) => run(() => apiPost(`${C}/directions/${dir.id}/levels/reorder`, { ids: moveIds(dir.levels.map((x) => x.id), i, m) }), t("level.reordered"))}
                menu={[
                  {
                    label: tc("edit"),
                    icon: "edit",
                    onSelect: () => {
                      setLevelId(l.id);
                      setEditing({ kind: "level-edit" });
                    },
                  },
                  "separator",
                  {
                    label: t("delete"),
                    icon: "trash",
                    danger: true,
                    onSelect: () =>
                      void askDelete(l.deleteBlockers, t("level.blocked", { name: l.code }), t("level.confirmDelete", { name: l.code }), () =>
                        void run(() => apiSend("DELETE", `${C}/levels/${l.id}`), t("level.deleted"), () => setLevelId("")),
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
          title={t("topic.column")}
          meta={level ? t("topic.meta", { code: level.code, title: level.title, n: level.topics.length }) : t("topic.pickLevel")}
          visible={step === 2}
          back={{ label: dir ? t("topic.back", { dir: dir.title }) : t("level.column"), onClick: () => setStep(1) }}
          action={
            level ? (
              <Button size="sm" variant="secondary" iconLeft="plus" onClick={() => setEditing({ kind: "topic-new" })} data-testid="topic-add">
                {t("topic.add")}
              </Button>
            ) : null
          }
        >
          {!level ? <Empty>{t("topic.noLevel")}</Empty> : null}
          {level && level.topics.length === 0 ? <Empty>{t("topic.empty")}</Empty> : null}
          {level && level.topicsReorderBlocker && level.topics.length > 1 ? <Callout>{t("reorderLocked", { reason: level.topicsReorderBlocker })}</Callout> : null}
          <ol className="space-y-1.5">
            {level?.topics.map((x, i) => (
              <Row
                key={x.id}
                title={x.title}
                sub={
                  (x.publishedLessons !== x.lessons ? t("topic.lessonsPublished", { n: x.lessons, p: x.publishedLessons }) : t("topic.lessons", { n: x.lessons })) +
                  (x.questions ? t("topic.questions", { n: x.questions }) : "")
                }
                lead={
                  <span className="inline-grid size-8 shrink-0 place-items-center rounded-[8px] bg-surface text-caption font-bold tabular-nums ring-1 ring-inset ring-line max:rounded-none max:ring-2 max:ring-fg">
                    {x.ord}
                  </span>
                }
                index={i}
                count={level.topics.length}
                moveBlocked={busyMsg ?? level.topicsReorderBlocker}
                lockedOrder={!!level.topicsReorderBlocker}
                onMove={(m) => run(() => apiPost(`${C}/levels/${level.id}/topics/reorder`, { ids: moveIds(level.topics.map((x) => x.id), i, m) }), t("topic.reordered"))}
                menu={[
                  { label: tc("edit"), icon: "edit", onSelect: () => setEditing({ kind: "topic-edit", id: x.id }) },
                  "separator",
                  {
                    label: t("delete"),
                    icon: "trash",
                    danger: true,
                    onSelect: () =>
                      void askDelete(x.deleteBlockers, t("topic.blocked", { name: x.title }), t("topic.confirmDelete", { name: x.title }), () =>
                        void run(() => apiSend("DELETE", `${C}/topics/${x.id}`), t("topic.deleted")),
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
