"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui-v2";
import { RuleSections } from "@/features/grammar/components/RuleSections";
import { Field, chipCls, inputCls, primaryBtn, smallBtn } from "@/features/staff/kit";
import type { PublicTranslation } from "@/lib/grammar/public-data";
import { cn } from "@/lib/cn";
import { fromContent, toContent, type BlockF, type FormState } from "./content-form";
import { gcall, STATUS_TONE, type Issue, type LanguageCfg, type RevisionView, type RuleView } from "./gapi";

type Props = {
  rule: RuleView;
  revision: RevisionView;
  lang: LanguageCfg;
  /** Tasdiqlangan oldingi revision (farq ko'rsatish uchun, ixtiyoriy) */
  role: "TEACHER" | "ADMIN";
  base: string;
};

function toPreview(f: FormState, revisionNo: number, labels: { untitled: string; unreviewed: string }): PublicTranslation {
  const c = toContent(f) as Record<string, unknown>;
  return {
    title: (c.title as string) || labels.untitled,
    summary: c.summary as string,
    revision: revisionNo,
    reviewedAt: "",
    reviewedByName: labels.unreviewed,
    formulas: c.formulas as PublicTranslation["formulas"],
    examples: c.examples as PublicTranslation["examples"],
    exceptions: c.exceptions as PublicTranslation["exceptions"],
    commonMistakes: c.commonMistakes as PublicTranslation["commonMistakes"],
    blocks: c.blocks as PublicTranslation["blocks"],
    keywords: c.keywords as string[],
    sources: (c.sources as { title: string; url?: string; license?: string; attribution?: string }[]).map((s) => ({
      title: s.title,
      ...(s.url ? { url: s.url } : {}),
      ...(s.license ? { license: s.license } : {}),
      ...(s.attribution ? { note: s.attribution } : {}),
    })),
    body: c.body as string,
  };
}

function Group({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <fieldset className="rounded-card bg-surface p-4 ring-1 ring-inset ring-line/70 shadow-card max:border-[3px] max:border-fg max:ring-0">
      <legend className="float-left mb-3 w-full text-h2">{title}</legend>
      <div className="space-y-4">{children}</div>
      {action ? <div className="mt-4">{action}</div> : null}
    </fieldset>
  );
}

function ListRow({ children, onRemove, label }: { children: ReactNode; onRemove: () => void; label: string }) {
  const t = useTranslations("staff.grammar.editor");
  return (
    <div className="relative rounded-[14px] p-3 ring-1 ring-inset ring-line max:rounded-none max:border-2 max:border-fg max:ring-0">
      <button type="button" onClick={onRemove} aria-label={t("removeRow", { label })} className={cn(smallBtn, "absolute right-2 top-2 size-11 px-0")}>
        ×
      </button>
      <div className="grid gap-3 pr-12 md:grid-cols-2">{children}</div>
    </div>
  );
}

export function RuleEditor({ rule, revision, lang, role, base }: Props) {
  const t = useTranslations("staff.grammar.editor");
  const tg = useTranslations("staff.grammar");
  const router = useRouter();
  const editable = revision.canEdit;
  const [form, setForm] = useState<FormState>(() => fromContent(revision.content));
  const [rev, setRev] = useState(revision.rev);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [meta, setMeta] = useState({ slug: rule.slug, category: rule.category, level: rule.level?.value ?? "" });
  const formRef = useRef(form);
  formRef.current = form;

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const patch = (p: Partial<FormState>) => {
    setForm((f) => ({ ...f, ...p }));
    setDirty(true);
  };
  const preview = useMemo(() => {
    try {
      return toPreview(form, revision.revisionNo, { untitled: t("untitled"), unreviewed: t("unreviewed") });
    } catch {
      return null;
    }
  }, [form, revision.revisionNo, t]);

  async function save(): Promise<boolean> {
    setBusy("save");
    setMsg(null);
    setIssues([]);
    const neverApproved = !rule.revisions.some((r) => r.approvedAt);
    const res = await gcall<{ rev: number }>("PUT", `/staff/grammar/manage/revisions/${revision.id}`, {
      rev,
      content: toContent(form),
      ...(neverApproved
        ? { meta: { slug: meta.slug, category: meta.category, ...(lang.levelSystem !== "none" ? { level: meta.level ? { system: lang.levelSystem, value: meta.level } : null } : {}) } }
        : {}),
    });
    setBusy(null);
    if (res.ok) {
      setRev(res.data.rev);
      setDirty(false);
      setMsg({ tone: "ok", text: t("saved") });
      return true;
    }
    setIssues(res.issues);
    setMsg({ tone: "err", text: res.status === 409 ? `${res.message}` : res.message });
    return false;
  }

  async function act(kind: "submit" | "withdraw") {
    if (kind === "submit" && dirty && !(await save())) return;
    setBusy(kind);
    setMsg(null);
    setIssues([]);
    const res = await gcall("POST", `/staff/grammar/manage/revisions/${revision.id}/${kind}`);
    setBusy(null);
    if (res.ok) {
      setDirty(false);
      router.refresh();
      setMsg({ tone: "ok", text: kind === "submit" ? t("submitted") : t("withdrawn") });
    } else {
      setIssues(res.issues);
      setMsg({ tone: "err", text: res.message });
    }
  }

  async function remove() {
    const reason = window.prompt(t("deleteAsk"));
    if (!reason || reason.trim().length < 3) return;
    setBusy("delete");
    const res = await gcall("DELETE", `/staff/grammar/manage/rules/${rule.id}`, { reason });
    setBusy(null);
    if (res.ok) {
      setDirty(false);
      router.push(base);
    } else setMsg({ tone: "err", text: res.message });
  }

  const input = (value: string, onChange: (v: string) => void, extra: { placeholder?: string; lang?: string; multiline?: boolean; rows?: number } = {}) =>
    extra.multiline ? (
      <textarea className={inputCls} rows={extra.rows ?? 3} value={value} disabled={!editable} lang={extra.lang} placeholder={extra.placeholder} onChange={(e) => onChange(e.target.value)} />
    ) : (
      <input className={inputCls} value={value} disabled={!editable} lang={extra.lang} placeholder={extra.placeholder} onChange={(e) => onChange(e.target.value)} />
    );

  const hasStress = lang.scripts.includes("Cyrl");
  const hasRuby = lang.scripts.includes("Jpan");
  const catTitle = (id: string) => lang.categories.find((c) => c.id === id)?.title.uz ?? id;

  return (
    <div data-testid="rule-editor">
      <div className="flex flex-wrap items-center gap-3">
        <span data-testid="rev-status" className="inline-flex">
          <Badge tone={STATUS_TONE[revision.status]}>{tg(`status.${revision.status}`)}</Badge>
        </span>
        <span className="text-small text-fg-muted">{rule.id} · {rule.lang} · v{revision.revisionNo}</span>
        {revision.selfApproved && <span className={cn(chipCls, "bg-tint-rose text-ink-rose")}>{t("selfApproved")}</span>}
        {rule.hidden && <span className={cn(chipCls, "bg-fg text-fg-inverse")}>{t("hidden")}</span>}
        {rule.state === "RETIRED" && <span className={cn(chipCls, "bg-fg text-fg-inverse")}>{t("retired")}</span>}
        {dirty && <span className={cn(chipCls, "bg-tint-sun text-ink-sun")}>{t("dirty")}</span>}
      </div>

      {revision.status === "CHANGES_REQUESTED" && revision.reviewNote && (
        <div role="note" className="mt-4 rounded-[14px] bg-danger/10 p-4 text-danger-700 max:rounded-none max:border-2 max:border-fg" data-testid="feedback">
          <p className="text-small font-semibold">{t("adminNote")}</p>
          <p className="mt-1 whitespace-pre-wrap text-body text-fg">{revision.reviewNote}</p>
        </div>
      )}
      {revision.status === "REJECTED" && revision.reviewNote && (
        <div role="note" className="mt-4 rounded-card bg-surface p-4 ring-1 ring-inset ring-line/70 shadow-card max:border-[3px] max:border-fg max:ring-0">
          <p className="text-small font-semibold">{t("rejected")}</p>
          <p className="mt-1 whitespace-pre-wrap text-body text-fg">{revision.reviewNote}</p>
        </div>
      )}
      {!editable && (
        <p className="mt-4 rounded-[14px] bg-surface-2 p-3 text-small max:rounded-none max:border-2 max:border-dashed max:border-fg max:bg-surface" data-testid="readonly-note">
          {revision.status === "APPROVED"
            ? t("roApproved")
            : revision.status === "IN_REVIEW"
              ? t("roReview")
              : t("roOther")}
        </p>
      )}

      <div role="tablist" aria-label={t("viewAria")} className="mt-6 flex gap-2 lg:hidden">
        {(["edit", "preview"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn(smallBtn, "flex-1")}>
            {k === "edit" ? t("tabEdit") : t("tabPreview")}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <form className={cn("space-y-6", tab === "preview" && "hidden lg:block")} onSubmit={(e) => { e.preventDefault(); void save(); }} aria-label={t("formAria")}>
          <Group title={t("gMain")}>
            <Field label={t("title")}>{input(form.title, (v) => patch({ title: v }))}</Field>
            <Field label={t("summary")} hint={t("summaryHint")}>{input(form.summary, (v) => patch({ summary: v }), { multiline: true, rows: 3 })}</Field>
            {!rule.revisions.some((r) => r.approvedAt) && (
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label={t("slug")}>
                  <input className={inputCls} value={meta.slug} disabled={!editable} onChange={(e) => { setMeta({ ...meta, slug: e.target.value }); setDirty(true); }} />
                </Field>
                <Field label={t("category")}>
                  <select className={inputCls} value={meta.category} disabled={!editable} onChange={(e) => { setMeta({ ...meta, category: e.target.value }); setDirty(true); }}>
                    {lang.categories.map((c) => <option key={c.id} value={c.id}>{catTitle(c.id)}</option>)}
                  </select>
                </Field>
                {lang.levelSystem !== "none" && (
                  <Field label={t("level")}>
                    <select className={inputCls} value={meta.level} disabled={!editable} onChange={(e) => { setMeta({ ...meta, level: e.target.value }); setDirty(true); }}>
                      <option value="">—</option>
                      {(lang.levelSystem === "jlpt" ? ["N5", "N4", "N3", "N2", "N1"] : ["A1", "A2", "B1", "B2", "C1", "C2"]).map((l) => <option key={l}>{l}</option>)}
                    </select>
                  </Field>
                )}
              </div>
            )}
          </Group>

          <Group title={t("gBody")}>
            <Field label={t("text")} hint={t("bodyHint", { tag: '<Callout tone="info">' })}>
              {input(form.body, (v) => patch({ body: v }), { multiline: true, rows: 10 })}
            </Field>
          </Group>

          <Group title={t("gFormulas")} action={editable && <button type="button" className={smallBtn} onClick={() => patch({ formulas: [...form.formulas, { label: "", pattern: "", note: "" }] })}>{t("addFormula")}</button>}>
            {form.formulas.map((x, i) => (
              <ListRow key={i} label={t("formula")} onRemove={() => patch({ formulas: form.formulas.filter((_, j) => j !== i) })}>
                <Field label={t("name")}>{input(x.label, (v) => patch({ formulas: form.formulas.map((y, j) => (j === i ? { ...y, label: v } : y)) }))}</Field>
                <Field label={t("pattern")}>{input(x.pattern, (v) => patch({ formulas: form.formulas.map((y, j) => (j === i ? { ...y, pattern: v } : y)) }), { lang: lang.code })}</Field>
                <Field label={t("note")}>{input(x.note, (v) => patch({ formulas: form.formulas.map((y, j) => (j === i ? { ...y, note: v } : y)) }))}</Field>
              </ListRow>
            ))}
          </Group>

          <Group title={t("gExamples")} action={editable && <button type="button" className={smallBtn} onClick={() => patch({ examples: [...form.examples, { text: "", translation: "", note: "", reading: "", stressed: "", ruby: "" }] })}>{t("addExample")}</button>}>
            {form.examples.map((x, i) => {
              const set = (k: keyof typeof x) => (v: string) => patch({ examples: form.examples.map((y, j) => (j === i ? { ...y, [k]: v } : y)) });
              return (
                <ListRow key={i} label={t("example")} onRemove={() => patch({ examples: form.examples.filter((_, j) => j !== i) })}>
                  <Field label={t("exText", { lang: lang.name })}>{input(x.text, set("text"), { lang: lang.code })}</Field>
                  <Field label={t("translation")}>{input(x.translation, set("translation"))}</Field>
                  <Field label={t("note")}>{input(x.note, set("note"))}</Field>
                  <Field label={t("reading")}>{input(x.reading, set("reading"))}</Field>
                  {hasStress && <Field label={t("stressed")} hint={t("stressedHint")}>{input(x.stressed, set("stressed"), { lang: lang.code })}</Field>}
                  {hasRuby && <Field label={t("furigana")} hint={t("furiganaHint")}>{input(x.ruby, set("ruby"), { lang: "ja" })}</Field>}
                </ListRow>
              );
            })}
          </Group>

          <Group title={t("gExceptions")} action={editable && <button type="button" className={smallBtn} onClick={() => patch({ exceptions: [...form.exceptions, { title: "", body: "" }] })}>{t("addException")}</button>}>
            {form.exceptions.map((x, i) => (
              <ListRow key={i} label={t("exception")} onRemove={() => patch({ exceptions: form.exceptions.filter((_, j) => j !== i) })}>
                <Field label={t("exTitle")}>{input(x.title, (v) => patch({ exceptions: form.exceptions.map((y, j) => (j === i ? { ...y, title: v } : y)) }))}</Field>
                <Field label={t("text")}>{input(x.body, (v) => patch({ exceptions: form.exceptions.map((y, j) => (j === i ? { ...y, body: v } : y)) }), { multiline: true })}</Field>
              </ListRow>
            ))}
          </Group>

          <Group title={t("gMistakes")} action={editable && <button type="button" className={smallBtn} onClick={() => patch({ commonMistakes: [...form.commonMistakes, { wrong: "", right: "", explanation: "" }] })}>{t("addMistake")}</button>}>
            {form.commonMistakes.map((x, i) => {
              const set = (k: keyof typeof x) => (v: string) => patch({ commonMistakes: form.commonMistakes.map((y, j) => (j === i ? { ...y, [k]: v } : y)) });
              return (
                <ListRow key={i} label={t("mistake")} onRemove={() => patch({ commonMistakes: form.commonMistakes.filter((_, j) => j !== i) })}>
                  <Field label={t("wrong")}>{input(x.wrong, set("wrong"), { lang: lang.code })}</Field>
                  <Field label={t("right")}>{input(x.right, set("right"), { lang: lang.code })}</Field>
                  <Field label={t("explanation")}>{input(x.explanation, set("explanation"), { multiline: true })}</Field>
                </ListRow>
              );
            })}
          </Group>

          <Group
            title={t("gBlocks")}
            action={
              editable && (
                <div className="flex flex-wrap gap-2">
                  {lang.blocks.includes("table") && <button type="button" className={smallBtn} onClick={() => patch({ blocks: [...form.blocks, { kind: "table", caption: "", headers: "", rows: "" }] })}>{t("addTable")}</button>}
                  {lang.blocks.includes("conjugation") && <button type="button" className={smallBtn} onClick={() => patch({ blocks: [...form.blocks, { kind: "conjugation", caption: "", forms: "" }] })}>{t("addConj")}</button>}
                  {lang.blocks.includes("declension") && <button type="button" className={smallBtn} onClick={() => patch({ blocks: [...form.blocks, { kind: "declension", caption: "", word: "", gender: "", rows: "" }] })}>{t("addDecl")}</button>}
                </div>
              )
            }
          >
            {form.blocks.map((b, i) => {
              const set = (p: Partial<BlockF>) => patch({ blocks: form.blocks.map((y, j) => (j === i ? ({ ...y, ...p } as BlockF) : y)) });
              return (
                <ListRow key={i} label={t("block")} onRemove={() => patch({ blocks: form.blocks.filter((_, j) => j !== i) })}>
                  <Field label={t("kind", { kind: b.kind })}>{input(b.caption, (v) => set({ caption: v }), { placeholder: t("captionPh") })}</Field>
                  {b.kind === "table" && (
                    <>
                      <Field label={t("headers")} hint="a | b | c">{input(b.headers, (v) => set({ headers: v } as Partial<BlockF>))}</Field>
                      <Field label={t("rows")} hint={t("rowsHint")}>{input(b.rows, (v) => set({ rows: v } as Partial<BlockF>), { multiline: true, rows: 5, lang: lang.code })}</Field>
                    </>
                  )}
                  {b.kind === "conjugation" && (
                    <Field label={t("forms")} hint={t("formsHint")}>{input(b.forms, (v) => set({ forms: v } as Partial<BlockF>), { multiline: true, rows: 5, lang: lang.code })}</Field>
                  )}
                  {b.kind === "declension" && (
                    <>
                      <Field label={t("word")}>{input(b.word, (v) => set({ word: v } as Partial<BlockF>), { lang: lang.code })}</Field>
                      <Field label={t("rows")} hint={t("declHint")}>{input(b.rows, (v) => set({ rows: v } as Partial<BlockF>), { multiline: true, rows: 6, lang: lang.code })}</Field>
                    </>
                  )}
                </ListRow>
              );
            })}
          </Group>

          <Group title={t("gSources")} action={editable && <button type="button" className={smallBtn} onClick={() => patch({ sources: [...form.sources, { title: "", url: "", author: "", license: "", attribution: "", shareAlike: false, review: "", reviewNote: "" }] })}>{t("addSource")}</button>}>
            {form.sources.map((s, i) => {
              const set = (p: Partial<typeof s>) => patch({ sources: form.sources.map((y, j) => (j === i ? { ...y, ...p } : y)) });
              return (
                <ListRow key={i} label={t("source")} onRemove={() => patch({ sources: form.sources.filter((_, j) => j !== i) })}>
                  <Field label={t("name")}>{input(s.title, (v) => set({ title: v }))}</Field>
                  <Field label={t("url")}>{input(s.url, (v) => set({ url: v }))}</Field>
                  <Field label={t("author")}>{input(s.author, (v) => set({ author: v }))}</Field>
                  <Field label={t("license")} hint="original, CC0, CC BY 4.0, CC BY-SA 4.0 …">{input(s.license, (v) => set({ license: v }))}</Field>
                  <Field label={t("attribution")}>{input(s.attribution, (v) => set({ attribution: v }))}</Field>
                  <label className="flex min-h-11 items-center gap-2 text-small font-semibold">
                    <input type="checkbox" checked={s.shareAlike} disabled={!editable} onChange={(e) => set({ shareAlike: e.target.checked })} className="size-5 accent-[var(--color-brand-600)]" />
                    {t("shareAlike")}
                  </label>
                  {role === "ADMIN" && (
                    <Field label={t("licenseReview")}>
                      <select className={inputCls} value={s.review} disabled={!editable} onChange={(e) => set({ review: e.target.value as typeof s.review })}>
                        <option value="">—</option>
                        <option value="UNRESOLVED">UNRESOLVED</option>
                        <option value="ALLOWED">ALLOWED</option>
                        <option value="BLOCKED">BLOCKED</option>
                      </select>
                    </Field>
                  )}
                </ListRow>
              );
            })}
          </Group>

          <Group title={t("gExtra")}>
            <Field label={t("keywords")} hint={t("keywordsHint")}>{input(form.keywords, (v) => patch({ keywords: v }))}</Field>
            <Field label={t("related")} hint="gr_en_000001, gr_en_000002">{input(form.related, (v) => patch({ related: v }))}</Field>
          </Group>

          {issues.length > 0 && (
            <div role="alert" className="rounded-[14px] bg-danger/10 p-4 text-danger-700 max:rounded-none max:border-2 max:border-fg" data-testid="issues">
              <p className="text-small font-semibold">{t("issues", { n: issues.length })}</p>
              <ul className="mt-2 list-disc pl-5">
                {issues.map((i, k) => <li key={k}><code className="font-mono text-sm">{i.path}</code> — {i.message}</li>)}
              </ul>
            </div>
          )}
          {msg && (
            <p role={msg.tone === "err" ? "alert" : "status"} className={cn("rounded-[14px] p-3 text-small font-semibold max:rounded-none max:border-2 max:border-fg", msg.tone === "ok" ? "bg-tint-mint text-ink-mint" : "bg-danger/10 text-danger-700")} data-testid="msg">
              {msg.text}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            {editable && <button type="submit" className={primaryBtn} disabled={busy !== null} data-testid="save">{busy === "save" ? t("saving") : t("save")}</button>}
            {revision.canSubmit && <button type="button" className={smallBtn} disabled={busy !== null} onClick={() => void act("submit")} data-testid="submit">{t("submit")}</button>}
            {revision.canWithdraw && <button type="button" className={smallBtn} disabled={busy !== null} onClick={() => void act("withdraw")} data-testid="withdraw">{t("withdraw")}</button>}
            {rule.canDelete && <button type="button" className={smallBtn} disabled={busy !== null} onClick={() => void remove()} data-testid="delete">{t("delete")}</button>}
          </div>
        </form>

        <section aria-label={t("previewAria")} className={cn("min-w-0 rounded-card bg-surface p-4 ring-1 ring-inset ring-line/70 shadow-card max:border-[3px] max:border-fg max:ring-0 lg:sticky lg:top-6 lg:self-start", tab === "edit" && "hidden lg:block")} data-testid="preview">
          <p className="mb-4 text-small font-semibold text-fg-muted">{t("previewTitle")}</p>
          <h2 className="text-display" lang="uz">{preview?.title}</h2>
          {preview && <RuleSections t={preview} lang={lang.code} />}
        </section>
      </div>
    </div>
  );
}
