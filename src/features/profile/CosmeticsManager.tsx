"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Sheet, type BadgeTone } from "@/components/ui-v2";
import { apiGetJson, apiPost, apiSend } from "@/lib/api";
import { cn } from "@/lib/cn";
import { EmptyState, Field, LoadState, inputCls, primaryBtn, smallBtn } from "@/features/staff/kit";
import { ChipGroup, SelectField } from "@/features/staff/ui";
import { CosmeticThumb, DESIGNS, designsOfKind, type DesignKey } from "./designs";
import { KINDS, KIND_LABEL, RARITIES, RARITY_LABEL, type Cosmetic, type CosmeticKind, type Rarity } from "./types";

type Row = Cosmetic & {
  status: "DRAFT" | "ACTIVE" | "DISABLED";
  recommended?: { min: number; max: number };
  priceInRange?: boolean | null;
  purchases?: number;
};

const STATUS_LABEL = { DRAFT: "Qoralama", ACTIVE: "Faol", DISABLED: "To'xtatilgan" } as const;
const STATUS_TONE: Record<Row["status"], BadgeTone> = { DRAFT: "neutral", ACTIVE: "success", DISABLED: "warning" };
const RARITY_TONE: Record<Rarity, BadgeTone> = { COMMON: "neutral", RARE: "accent", EPIC: "premium", LEGENDARY: "brand" };
const EMPTY = { slug: "", name: "", description: "", kind: "FRAME" as CosmeticKind, rarity: "COMMON" as Rarity, previewKey: "" as DesignKey | "", season: "" };

const Alert = ({ children, tone = "danger" }: { children: React.ReactNode; tone?: "danger" | "warning" }) => (
  <p
    role={tone === "danger" ? "alert" : "status"}
    className={cn(
      "rounded-[12px] px-3 py-2 text-small font-semibold [overflow-wrap:anywhere] max:rounded-none max:border-2 max:border-fg",
      tone === "danger" ? "bg-tint-rose text-ink-rose" : "bg-tint-sun text-ink-sun",
    )}
  >
    {children}
  </p>
);

/** Tayyor dizayn tanlash + saqlashdan oldin preview. Faqat tasdiqlangan registrdan tanlanadi. */
function DesignPicker({ kind, value, onChange, name, rarity }: { kind: CosmeticKind; value: DesignKey | ""; onChange: (k: DesignKey | "") => void; name: string; rarity: Rarity }) {
  const options = designsOfKind(kind);
  const pseudo: Cosmetic = {
    id: "preview",
    slug: "preview",
    kind,
    rarity,
    name: name || (value ? DESIGNS[value].label : "Preview"),
    description: "",
    priceXp: null,
    preview: value ? { key: value } : null,
    season: null,
  };
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_180px] sm:items-end">
      <SelectField label="Tayyor dizayn" value={value} onChange={(e) => onChange(e.target.value as DesignKey | "")}>
        <option value="">— tanlanmagan —</option>
        {options.map((k) => (
          <option key={k} value={k}>
            {DESIGNS[k].label}
          </option>
        ))}
      </SelectField>
      <div>
        <p className="mb-1 text-small font-semibold">Ko&apos;rinishi</p>
        <div className="overflow-hidden rounded-[12px] ring-1 ring-inset ring-line max:rounded-none max:ring-2 max:ring-fg">
          <CosmeticThumb item={pseudo} initials="IZ" />
        </div>
      </div>
    </div>
  );
}

function RowEditor({ row, busy, onSave, onCancel }: { row: Row; busy: boolean; onSave: (patch: Record<string, unknown>) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState(row.name);
  const [description, setDescription] = useState(row.description);
  const [rarity, setRarity] = useState<Rarity>(row.rarity);
  const [key, setKey] = useState<DesignKey | "">((row.preview?.key as DesignKey | undefined) ?? "");
  const [price, setPrice] = useState(row.priceXp === null ? "" : String(row.priceXp));
  const rec = row.recommended;
  const n = price.trim() === "" ? null : Number(price);
  const invalid = n !== null && (!Number.isInteger(n) || n <= 0);
  const outside = n !== null && !invalid && rec ? n < rec.min || n > rec.max : false;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nomi">
          <input className={inputCls} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </Field>
        <SelectField label="Noyoblik" value={rarity} onChange={(e) => setRarity(e.target.value as Rarity)}>
          {RARITIES.map((r) => (
            <option key={r} value={r}>
              {RARITY_LABEL[r]}
            </option>
          ))}
        </SelectField>
      </div>
      <Field label="Tavsif">
        <input className={inputCls} value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <DesignPicker kind={row.kind} value={key} onChange={setKey} name={name} rarity={rarity} />
      <Field label="Narx (XP)" hint={rec ? `Tavsiya (${RARITY_LABEL[row.rarity]}): ${rec.min}–${rec.max} XP. Bo'sh = narx belgilanmagan` : "Bo'sh = narx belgilanmagan"}>
        <input className={cn(inputCls, "tabular-nums")} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))} placeholder="masalan, 250" />
      </Field>
      {(row.purchases ?? 0) > 0 && (
        <p className="text-small text-fg-muted">Bu bezak {row.purchases} marta sotib olingan: narx o&apos;zgarsa avvalgi xaridlar va egalik o&apos;zgarmaydi.</p>
      )}
      {invalid && <Alert>Narx noldan katta butun son bo&apos;lsin</Alert>}
      {outside && rec && (
        <Alert tone="warning">
          Ogohlantirish: {n} XP tavsiya diapazonidan ({rec.min}–{rec.max}) tashqarida. Saqlash mumkin.
        </Alert>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={primaryBtn}
          disabled={busy || !name.trim() || invalid}
          onClick={() => onSave({ name, description, rarity, priceXp: n, ...(key && { previewKey: key }) })}
        >
          Saqlash
        </button>
        <button type="button" className={smallBtn} onClick={onCancel}>
          Bekor qilish
        </button>
      </div>
    </div>
  );
}

function CreateForm({ busy, err, onCreate }: { busy: boolean; err: string; onCreate: (f: typeof EMPTY) => Promise<boolean> }) {
  const [form, setForm] = useState(EMPTY);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nomi">
          <input className={inputCls} value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
        </Field>
        <Field label="Slug" hint="kichik harf, raqam va chiziqcha">
          <input className={inputCls} value={form.slug} maxLength={60} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
        </Field>
        <SelectField label="Turi" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as CosmeticKind, previewKey: "" })}>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </SelectField>
        <SelectField label="Noyoblik" value={form.rarity} onChange={(e) => setForm({ ...form, rarity: e.target.value as Rarity })}>
          {RARITIES.map((r) => (
            <option key={r} value={r}>
              {RARITY_LABEL[r]}
            </option>
          ))}
        </SelectField>
        <div className="sm:col-span-2">
          <DesignPicker kind={form.kind} value={form.previewKey} onChange={(k) => setForm({ ...form, previewKey: k })} name={form.name} rarity={form.rarity} />
          {form.kind === "EFFECT" && <p className="mt-1 text-small text-fg-muted">Effekt dizaynlari hali yo&apos;q.</p>}
        </div>
        <Field label="Mavsum (ixtiyoriy)">
          <input className={inputCls} value={form.season} maxLength={60} onChange={(e) => setForm({ ...form, season: e.target.value })} />
        </Field>
        <Field label="Tavsif">
          <input className={inputCls} value={form.description} maxLength={300} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
      </div>
      <p className="text-small text-fg-muted">Bezak qoralama bo&apos;lib yaratiladi; narx keyin, tahrirlashda belgilanadi.</p>
      {err && <Alert>{err}</Alert>}
      <button
        type="button"
        className={primaryBtn}
        disabled={busy || !form.slug || !form.name}
        onClick={async () => {
          if (await onCreate(form)) setForm(EMPTY);
        }}
      >
        Qo&apos;shish
      </button>
    </div>
  );
}

type KindFilter = "ALL" | CosmeticKind;

/**
 * Admin: bezaklar katalogi (docs/ustoz-admin U5.5) — kartalar to'ri, yaratish/tahrirlash varaqda.
 * O'chirish yo'q: to'xtatilgan bezak egalarida qoladi. Sotish/XP yechish bu yerda yo'q.
 */
export function CosmeticsManager() {
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [formErr, setFormErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [kind, setKind] = useState<KindFilter>("ALL");

  const load = useCallback(async () => {
    const r = await apiGetJson<Row[]>("/admin/cosmetics");
    if (r.ok) {
      setRows(r.data);
      setStatus("ready");
    } else {
      setError(r.message);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    apiGetJson<Row[]>("/admin/cosmetics").then((r) => {
      if (r.ok) {
        setRows(r.data);
        setStatus("ready");
      } else {
        setError(r.message);
        setStatus("error");
      }
    });
  }, []);

  async function create(form: typeof EMPTY) {
    setBusy(true);
    setFormErr("");
    const r = await apiPost("/admin/cosmetics", {
      slug: form.slug,
      name: form.name,
      description: form.description,
      kind: form.kind,
      rarity: form.rarity,
      ...(form.previewKey && { previewKey: form.previewKey }),
      ...(form.season && { season: form.season }),
    });
    setBusy(false);
    if (r.ok) {
      setCreating(false);
      toast.success("Bezak qoralama sifatida qo'shildi");
      await load();
      return true;
    }
    setFormErr(Object.values(r.fieldErrors)[0] ?? r.message);
    return false;
  }

  async function patch(id: string, body: Record<string, unknown>, success = "Saqlandi") {
    setBusy(true);
    setFormErr("");
    const r = await apiSend("PATCH", `/admin/cosmetics/${id}`, body);
    setBusy(false);
    if (r.ok) {
      setEditing(null);
      toast.success(success);
      await load();
    } else if (editing) setFormErr(r.message);
    else toast.error(r.message);
  }

  const shown = useMemo(() => (kind === "ALL" ? rows : rows.filter((r) => r.kind === kind)), [rows, kind]);
  const editRow = rows.find((r) => r.id === editing) ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChipGroup<KindFilter>
          label="Turi bo'yicha"
          value={kind}
          onChange={setKind}
          options={[{ value: "ALL", label: `Hammasi${rows.length ? ` · ${rows.length}` : ""}` }, ...KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))]}
          className="min-w-0 flex-1"
        />
        <Button
          iconLeft="plus"
          onClick={() => {
            setFormErr("");
            setCreating(true);
          }}
          data-testid="cosmetic-add"
        >
          Yangi bezak
        </Button>
      </div>

      <Sheet open={creating} onOpenChange={setCreating} title="Yangi bezak (qoralama)">
        <CreateForm busy={busy} err={formErr} onCreate={create} />
      </Sheet>
      <Sheet open={!!editRow} onOpenChange={(o) => !o && setEditing(null)} title={editRow ? `Tahrirlash: ${editRow.name}` : "Tahrirlash"}>
        {editRow ? (
          <>
            <RowEditor key={editRow.id} row={editRow} busy={busy} onSave={(b) => patch(editRow.id, b)} onCancel={() => setEditing(null)} />
            {formErr && (
              <div className="mt-3">
                <Alert>{formErr}</Alert>
              </div>
            )}
          </>
        ) : null}
      </Sheet>

      <section aria-label="Bezaklar ro'yxati">
        <LoadState
          status={status}
          error={error}
          onRetry={() => {
            setStatus("loading");
            void load();
          }}
        />
        {status === "ready" && rows.length === 0 && <EmptyState title="Hali bezak yo'q">«Yangi bezak» tugmasi bilan birinchisini qo&apos;shing.</EmptyState>}
        {status === "ready" && rows.length > 0 && shown.length === 0 && <EmptyState title="Bu turda bezak yo'q" />}
        {status === "ready" && shown.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="cosmetics-grid">
            {shown.map((r) => (
              <li
                key={r.id}
                className={cn(
                  "flex flex-col overflow-hidden rounded-card bg-surface shadow-card ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:ring-0",
                  r.status === "DISABLED" && "opacity-75",
                )}
              >
                <div className="border-b border-line max:border-b-2 max:border-fg">
                  <CosmeticThumb item={r} initials="IZ" className="h-24" />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 text-body font-semibold [overflow-wrap:anywhere]">{r.name}</p>
                    <Badge tone={STATUS_TONE[r.status]} className="shrink-0">
                      {STATUS_LABEL[r.status]}
                    </Badge>
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Badge>{KIND_LABEL[r.kind]}</Badge>
                    <Badge tone={RARITY_TONE[r.rarity]}>{RARITY_LABEL[r.rarity]}</Badge>
                    {r.priceInRange === false && <Badge tone="warning">Diapazondan tashqari</Badge>}
                  </p>
                  <p className="mt-2 text-small">
                    <span className="font-semibold tabular-nums">{r.priceXp === null ? "Narx yo'q" : `${r.priceXp} XP`}</span>
                    {r.purchases ? <span className="text-fg-muted"> · {r.purchases} xarid</span> : null}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-caption text-fg-muted">{r.slug}</p>
                  <div className="mt-auto flex flex-wrap gap-2 pt-3">
                    <button
                      type="button"
                      className={smallBtn}
                      onClick={() => {
                        setFormErr("");
                        setEditing(r.id);
                      }}
                    >
                      Tahrirlash
                    </button>
                    {r.status !== "ACTIVE" && (
                      <button
                        type="button"
                        className={smallBtn}
                        disabled={busy || !r.preview?.key}
                        title={r.preview?.key ? undefined : "Dizayn tanlanmagan"}
                        onClick={() => patch(r.id, { status: "ACTIVE" }, "Bezak faollashtirildi")}
                      >
                        Faollashtirish
                      </button>
                    )}
                    {r.status === "ACTIVE" && (
                      <button type="button" className={smallBtn} disabled={busy} onClick={() => patch(r.id, { status: "DISABLED" }, "Bezak to'xtatildi")}>
                        To&apos;xtatish
                      </button>
                    )}
                  </div>
                  {r.status !== "ACTIVE" && !r.preview?.key ? <p className="mt-2 text-caption text-fg-muted">Faollashtirish uchun avval dizayn tanlang.</p> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
