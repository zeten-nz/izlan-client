"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui-v2";
import { inputCls, primaryBtn, smallBtn } from "@/features/staff/kit";
import { Panel } from "@/features/staff/ui";
import { cn } from "@/lib/cn";
import { fmtDateTime } from "./fmt";
import { gcall } from "./gapi";

type Gate = { gate: string; ruleId?: string; message: string };
type Preview = { ok: boolean; noChanges: boolean; snapshotHash: string; itemCount: number; errors: Gate[]; warnings: Gate[]; diff: { added: string[]; changed: string[]; removed: string[] }; impact: { ruleId: string; lessons: { id: string; title: string }[] }[] };
export type ReleaseRow = { id: string; seq: number; snapshotHash: string; note: string | null; createdAt: string; _count: { items: number } };
export type Activation = { seq: number; releaseId: string; action: string; actor: string; reason: string; previousReleaseId: string | null; createdAt: string };
export type Status = { active: { id: string; seq: number; snapshotHash: string; activatedAt: string; actor: string; reason: string } | null; overlayVersion: number };

/** Natija xabari (muvaffaqiyat / xato) — ko'rib chiqish paneli bilan bir xil. */
export function ResultMsg({ msg, testId }: { msg: { tone: "ok" | "err"; text: string }; testId: string }) {
  return (
    <p
      role={msg.tone === "err" ? "alert" : "status"}
      className={cn(
        "mt-3 rounded-[12px] p-3 text-small font-semibold [overflow-wrap:anywhere] max:rounded-none max:border-2 max:border-fg",
        msg.tone === "ok" ? "bg-tint-mint text-ink-mint" : "bg-tint-rose text-ink-rose",
      )}
      data-testid={testId}
    >
      {msg.text}
    </p>
  );
}

const dt = "text-small font-semibold text-fg-muted max:text-fg";

/** Release nomzodlari. Admin nomzod yarata oladi; AKTIVLASHTIRISH production'da faqat deploy pipeline/CLI orqali (UI'da tugma yo'q). */
export function ReleasePanel({ status, releases, activations }: { status: Status; releases: ReleaseRow[]; activations: Activation[] }) {
  const router = useRouter();
  const [pv, setPv] = useState<Preview | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [note, setNote] = useState("");

  async function preview() {
    setBusy("pv");
    setMsg(null);
    const r = await gcall<Preview>("POST", "/admin/grammar/releases/preview", {});
    setBusy(null);
    if (r.ok) setPv(r.data);
    else setMsg({ tone: "err", text: r.message });
  }
  async function create() {
    setBusy("create");
    setMsg(null);
    const r = await gcall<{ releaseId: string; seq: number }>("POST", "/admin/grammar/releases/candidate", { note: note || undefined });
    setBusy(null);
    if (r.ok) {
      setMsg({ tone: "ok", text: `Nomzod yaratildi (#${r.data.seq}). Hali aktiv emas.` });
      router.refresh();
    } else setMsg({ tone: "err", text: r.message });
  }

  return (
    <div className="space-y-5">
      <div data-testid="active-release">
        <Panel title="Production holati" tone={status.active ? "default" : "danger"}>
          {status.active ? (
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[180px_1fr]">
              <dt className={dt}>Aktiv release</dt>
              <dd className="[overflow-wrap:anywhere]">
                <span className="font-semibold">#{status.active.seq}</span> <span className="font-mono text-caption text-fg-muted">{status.active.id}</span>
              </dd>
              <dt className={dt}>Xesh</dt>
              <dd className="font-mono text-caption [overflow-wrap:anywhere]">{status.active.snapshotHash}</dd>
              <dt className={dt}>Aktivlashtirilgan</dt>
              <dd className="tabular-nums">{fmtDateTime(status.active.activatedAt)}</dd>
              <dt className={dt}>Kim / sabab</dt>
              <dd className="[overflow-wrap:anywhere]">
                {status.active.actor} — {status.active.reason}
              </dd>
              <dt className={dt}>Overlay versiyasi</dt>
              <dd className="tabular-nums">{status.overlayVersion}</dd>
            </dl>
          ) : (
            <p role="status" className="text-small font-semibold text-ink-rose">
              Aktiv release yo&apos;q: grammatika o&apos;quvchilarga ko&apos;rinmaydi (fail-closed).
            </p>
          )}
          <div className="mt-4 rounded-[12px] bg-surface-2 p-3 text-small max:rounded-none max:border-2 max:border-dashed max:border-fg">
            Aktivlashtirish va orqaga qaytarish faqat deploy pipeline / boshqariladigan CLI orqali bajariladi (UI orqali emas):
            <code className="mt-1 block break-all font-mono text-caption text-fg-muted">
              node dist/grammar/cli.js activate --release &lt;id&gt; --expect-hash &lt;xesh&gt; --actor &lt;pipeline&gt; --reason &quot;…&quot; --backup-at &lt;ISO&gt;
            </code>
          </div>
        </Panel>
      </div>

      <Panel title="Yangi release nomzodi">
        <p className="text-small text-fg-muted">Barcha TASDIQLANGAN revisionlar darvozalardan o&apos;tkaziladi. Xato bo&apos;lsa nomzod yaratilmaydi.</p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button className={smallBtn} onClick={() => void preview()} disabled={busy !== null} data-testid="preview-release">
            Oldindan ko&apos;rish
          </button>
          <input aria-label="Izoh" className={cn(inputCls, "min-w-0 sm:flex-1")} placeholder="Izoh (ixtiyoriy)" value={note} onChange={(e) => setNote(e.target.value)} />
          <button
            className={primaryBtn}
            onClick={() => void create()}
            disabled={busy !== null || (pv !== null && (!pv.ok || pv.noChanges))}
            data-testid="create-candidate"
          >
            Nomzod yaratish
          </button>
        </div>
        {msg && <ResultMsg msg={msg} testId="release-msg" />}
        {pv && (
          <div className="mt-4 space-y-3 text-small" data-testid="preview-result">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              <Badge tone={pv.ok ? (pv.noChanges ? "neutral" : "success") : "danger"}>{pv.ok ? (pv.noChanges ? "O'zgarish yo'q" : "Tayyor") : "Darvozadan o'tmadi"}</Badge>
              {pv.ok ? (pv.noChanges ? "Aktiv release bilan bir xil" : `${pv.itemCount} ta element`) : null}
            </p>
            {pv.errors.length > 0 && (
              <ul className="list-disc rounded-[12px] bg-tint-rose p-3 pl-8 text-ink-rose max:rounded-none max:border-2 max:border-fg">
                {pv.errors.map((e, i) => (
                  <li key={i} className="[overflow-wrap:anywhere]">
                    <code>{e.gate}</code> {e.ruleId} — {e.message}
                  </li>
                ))}
              </ul>
            )}
            {pv.warnings.length > 0 && (
              <ul className="list-disc rounded-[12px] bg-tint-sun p-3 pl-8 text-ink-sun max:rounded-none max:border-2 max:border-fg">
                {pv.warnings.map((e, i) => (
                  <li key={i} className="[overflow-wrap:anywhere]">
                    <code>{e.gate}</code> {e.ruleId} — {e.message}
                  </li>
                ))}
              </ul>
            )}
            <p className="tabular-nums">
              Qo&apos;shiladi: {pv.diff.added.length} · O&apos;zgaradi: {pv.diff.changed.length} · Olinadi: {pv.diff.removed.length}
            </p>
            {pv.impact.map((x) => (
              <p key={x.ruleId} className="[overflow-wrap:anywhere]">
                Ta&apos;sir: {x.ruleId} → {x.lessons.map((l) => l.title).join(", ")}
              </p>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Release'lar">
        <ul className="space-y-2" data-testid="release-list">
          {releases.map((r) => {
            const active = status.active?.id === r.id;
            return (
              <li
                key={r.id}
                className={cn(
                  "rounded-[12px] p-3 text-small ring-1 ring-inset max:rounded-none max:border-2 max:ring-0",
                  active ? "bg-brand-50 ring-brand-300 max:border-fg max:bg-brand-300" : "ring-line max:border-fg",
                )}
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-body font-semibold tabular-nums">#{r.seq}</span>
                  {active && <Badge tone="success">Aktiv</Badge>}
                  <span className="text-fg-muted tabular-nums">
                    {r._count.items} element · {fmtDateTime(r.createdAt)}
                  </span>
                </span>
                <span className="mt-1 block font-mono text-caption text-fg-muted [overflow-wrap:anywhere]">
                  {r.id} · {r.snapshotHash}
                </span>
                {r.note && <span className="mt-1 block">{r.note}</span>}
              </li>
            );
          })}
          {releases.length === 0 && <li className="text-small text-fg-muted">Hali release yo&apos;q.</li>}
        </ul>
      </Panel>

      <Panel title="Aktivlashtirish tarixi">
        <ul className="divide-y divide-line text-small max:divide-fg">
          {activations.map((a) => (
            <li key={a.seq} className="py-2 [overflow-wrap:anywhere]">
              <span className="font-semibold tabular-nums">#{a.seq}</span> {a.action} → <span className="font-mono">{a.releaseId.slice(0, 8)}</span> · {a.actor} · {a.reason} ·{" "}
              <span className="text-fg-muted tabular-nums">{fmtDateTime(a.createdAt)}</span>
            </li>
          ))}
          {activations.length === 0 && <li className="py-2 text-fg-muted">Bo&apos;sh.</li>}
        </ul>
      </Panel>
    </div>
  );
}
