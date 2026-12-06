"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui-v2";
import { Checkbox } from "@/features/auth/components/fields";
import { smallBtn, inputCls, primaryBtn, dangerBtn } from "@/features/staff/kit";
import { Panel } from "@/features/staff/ui";
import { cn } from "@/lib/cn";
import { fmtDateTime } from "./fmt";
import { ResultMsg } from "./ReleasePanel";
import { gcall, STATUS_LABEL, STATUS_TONE, type RevisionView, type RuleView } from "./gapi";

type Event = { id: string; action: string; fromStatus: string | null; toStatus: string | null; note: string | null; actorId: string | null; createdAt: string };

const CHECKS = [
  ["grammar", "Grammatik tushuntirish to'g'ri"],
  ["examples", "Misollar to'g'ri va tabiiy"],
  ["translations", "Tarjimalar to'g'ri"],
  ["level", "Daraja mos"],
  ["license", "Manba va litsenziya tekshirildi"],
] as const;

const FIELDS = ["title", "summary", "body", "formulas", "examples", "exceptions", "commonMistakes", "blocks", "keywords", "sources", "related"] as const;

/** Oldingi tasdiqlangan revision bilan maydon-darajasidagi farq. */
function diffFields(prev: Record<string, unknown> | null, cur: Record<string, unknown>) {
  return FIELDS.filter((k) => JSON.stringify(prev?.[k] ?? null) !== JSON.stringify(cur[k] ?? null)).map((k) => ({
    field: k,
    before: prev?.[k] ?? null,
    after: cur[k] ?? null,
  }));
}

/** Admin: ko'rib chiqish (diff, checklist, tasdiqlash/tuzatish/rad), yashirish, nafaqa, yangi revision, tarix, foydalanish. */
export function ReviewPanel({ rule, revision }: { rule: RuleView; revision: RevisionView }) {
  const router = useRouter();
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [usage, setUsage] = useState<{ id: string; title: string }[] | null>(null);

  const prevApproved = rule.revisions.filter((r) => r.status === "APPROVED" && r.id !== revision.id).sort((a, b) => b.revisionNo - a.revisionNo)[0] ?? null;
  const diff = diffFields(prevApproved?.content ?? null, revision.content);
  const allChecked = CHECKS.every(([k]) => checks[k]);
  const open = rule.revisions.some((r) => ["DRAFT", "IN_REVIEW", "CHANGES_REQUESTED"].includes(r.status));

  useEffect(() => {
    void gcall<Event[]>("GET", `/admin/grammar/rules/${rule.id}/history`).then((r) => r.ok && setEvents(r.data));
    void gcall<{ id: string; title: string }[]>("GET", `/admin/grammar/rules/${rule.id}/usage`).then((r) => r.ok && setUsage(r.data));
  }, [rule.id, revision.status, rule.hidden]);

  async function run(label: string, method: "POST" | "DELETE", path: string, body?: unknown, after: "refresh" | "none" = "refresh") {
    setBusy(label);
    setMsg(null);
    const res = await gcall<{ selfApproved?: boolean }>(method, path, body);
    setBusy(null);
    if (res.ok) {
      setMsg({ tone: "ok", text: "Bajarildi" + (res.data?.selfApproved ? " (o'zi tasdiqlagan deb belgilandi)" : "") });
      if (after === "refresh") router.refresh();
    } else setMsg({ tone: "err", text: res.message + (res.issues.length ? `: ${res.issues.map((i) => i.message).join("; ")}` : "") });
  }

  const reason = (q: string) => {
    const r = window.prompt(q);
    return r && r.trim().length >= 3 ? r.trim() : null;
  };

  return (
    <aside className="space-y-5" aria-label="Ko'rib chiqish" data-testid="review-panel">
      {revision.status === "IN_REVIEW" && (
        <Panel title="Ko'rib chiqish" tone="brand">
          <p className="text-small text-fg-muted max:text-fg">Tasdiqlash faqat shu revisionni TASDIQLANGAN qiladi. O&apos;quvchiga ko&apos;rinishi uchun alohida release kerak.</p>

          <h3 className="mt-4 text-small font-semibold">Farq {prevApproved ? `(v${prevApproved.revisionNo} → v${revision.revisionNo})` : "(yangi qoida)"}</h3>
          {diff.length === 0 ? <p className="mt-1 text-small text-fg-muted">O&apos;zgarish yo&apos;q</p> : (
            <ul className="mt-2 space-y-2">
              {diff.map((d) => (
                <li key={d.field}>
                  <details>
                    <summary className="flex min-h-11 cursor-pointer items-center font-mono text-small font-semibold">{d.field}</summary>
                    <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-[10px] bg-tint-rose p-2 text-caption text-ink-rose max:rounded-none max:border-2 max:border-fg">- {JSON.stringify(d.before, null, 1)}</pre>
                    <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-[10px] bg-tint-mint p-2 text-caption text-ink-mint max:rounded-none max:border-2 max:border-fg">+ {JSON.stringify(d.after, null, 1)}</pre>
                  </details>
                </li>
              ))}
            </ul>
          )}

          <fieldset className="mt-4">
            <legend className="text-small font-semibold">Tekshiruv ro&apos;yxati</legend>
            {CHECKS.map(([k, label]) => (
              <div key={k} className="mt-1">
                <Checkbox label={label} checked={!!checks[k]} onChange={(e) => setChecks({ ...checks, [k]: e.target.checked })} />
              </div>
            ))}
          </fieldset>
          <label className="mt-4 block">
            <span className="text-small font-semibold">Izoh (tuzatish/rad uchun majburiy)</span>
            <textarea className={cn(inputCls, "mt-1")} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={primaryBtn} disabled={!allChecked || busy !== null} data-testid="approve"
              onClick={() => void run("approve", "POST", `/admin/grammar/revisions/${revision.id}/approve`, { contentHash: revision.contentHash, checks, note: note || undefined })}>
              Tasdiqlash
            </button>
            <button className={smallBtn} disabled={!note.trim() || busy !== null} data-testid="request-changes"
              onClick={() => void run("rc", "POST", `/admin/grammar/revisions/${revision.id}/request-changes`, { note })}>
              Tuzatish so&apos;rash
            </button>
            <button className={smallBtn} disabled={!note.trim() || busy !== null} data-testid="reject"
              onClick={() => void run("rj", "POST", `/admin/grammar/revisions/${revision.id}/reject`, { note })}>
              Rad etish
            </button>
          </div>
          {revision.authorId && (
            <p className="mt-3 text-small text-fg-muted max:text-fg">Muallif: {revision.authorLabel ?? revision.authorId}. Admin o&apos;zi yozganini tasdiqlasa, bu &laquo;o&apos;zi tasdiqlagan&raquo; deb belgilanadi va auditga yoziladi.</p>
          )}
        </Panel>
      )}

      <Panel title="Boshqaruv">
        <div className="flex flex-wrap gap-2">
          {revision.status === "APPROVED" && !open && rule.state === "OPEN" && (
            <button className={smallBtn} disabled={busy !== null} data-testid="new-revision"
              onClick={() => void (async () => {
                setBusy("nr");
                const res = await gcall<{ revisionId: string }>("POST", `/admin/grammar/rules/${rule.id}/revisions`);
                setBusy(null);
                if (res.ok) router.refresh();
                else setMsg({ tone: "err", text: res.message });
              })()}>
              Yangi revision ochish
            </button>
          )}
          {rule.state === "OPEN" && (
            rule.hidden ? (
              <button className={smallBtn} disabled={busy !== null} onClick={() => { const r = reason("Qayta ko'rsatish sababi:"); if (r) void run("unhide", "POST", `/admin/grammar/rules/${rule.id}/unhide`, { reason: r }); }}>Qayta ko&apos;rsatish</button>
            ) : (
              <button className={dangerBtn} disabled={busy !== null} data-testid="hide" onClick={() => { const r = reason("Yashirish sababi (darhol o'quvchilardan olinadi):"); if (r) void run("hide", "POST", `/admin/grammar/rules/${rule.id}/hide`, { reason: r }); }}>Yashirish (kill-switch)</button>
            )
          )}
          {rule.state === "OPEN" && (
            <button className={smallBtn} disabled={busy !== null} data-testid="retire" onClick={() => {
              const r = reason("Nafaqaga chiqarish sababi (qaytarib bo'lmaydi):");
              if (!r) return;
              const rep = window.prompt("Almashtiruvchi qoida ID (bo'sh qoldirish mumkin):")?.trim() || null;
              void (async () => {
                setBusy("retire");
                const res = await gcall("POST", `/admin/grammar/rules/${rule.id}/retire`, { reason: r, replacedById: rep });
                if (!res.ok && res.status === 409 && res.body?.usedBy && window.confirm(`Qoida ${(res.body.usedBy as unknown[]).length} ta darsda ishlatilmoqda. Baribir nafaqaga chiqarilsinmi?`)) {
                  const again = await gcall("POST", `/admin/grammar/rules/${rule.id}/retire`, { reason: r, replacedById: rep, acknowledgeUsage: true });
                  setBusy(null);
                  setMsg(again.ok ? { tone: "ok", text: "Nafaqaga chiqarildi (keyingi release'da kuchga kiradi)" } : { tone: "err", text: again.message });
                } else {
                  setBusy(null);
                  setMsg(res.ok ? { tone: "ok", text: "Nafaqaga chiqarildi (keyingi release'da kuchga kiradi)" } : { tone: "err", text: res.message });
                }
                router.refresh();
              })();
            }}>Nafaqaga chiqarish</button>
          )}
        </div>
        {msg && <ResultMsg msg={msg} testId="review-msg" />}
      </Panel>

      <Panel title="Versiyalar">
        <ul className="space-y-1">
          {rule.revisions.map((r) => (
            <li key={r.id}>
              <a
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-[12px] px-2 text-small hover:bg-surface-2 max:rounded-none",
                  r.id === revision.id ? "bg-surface-2 font-semibold max:bg-brand-300" : "",
                )}
                aria-current={r.id === revision.id || undefined}
                href={`?rev=${r.id}`}
              >
                <span className="tabular-nums">v{r.revisionNo}</span>
                <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                {r.selfApproved && <span className="text-caption text-fg-muted">o&apos;zi tasdiqlagan</span>}
              </a>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Foydalanish">
        {usage === null ? (
          <p className="text-small text-fg-muted">Yuklanmoqda…</p>
        ) : usage.length === 0 ? (
          <p className="text-small text-fg-muted">Nashr qilingan darslarda ishlatilmaydi.</p>
        ) : (
          <ul className="list-disc pl-5 text-small">
            {usage.map((u) => (
              <li key={u.id}>{u.title}</li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Hodisalar">
        <ul className="max-h-72 space-y-2 overflow-auto text-small">
          {events.map((e) => (
            <li key={e.id} className="[overflow-wrap:anywhere]">
              <span className="font-semibold">{e.action}</span> {e.fromStatus && e.toStatus ? `${e.fromStatus} → ${e.toStatus}` : ""} ·{" "}
              <span className="text-fg-muted tabular-nums">{fmtDateTime(e.createdAt)}</span>
              {e.note ? <span className="block text-fg-muted">{e.note}</span> : null}
            </li>
          ))}
          {events.length === 0 && <li className="text-fg-muted">Hali hodisa yo&apos;q.</li>}
        </ul>
      </Panel>
    </aside>
  );
}
