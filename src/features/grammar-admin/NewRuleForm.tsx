"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field, inputCls, primaryBtn } from "@/features/staff/kit";
import { slugify, SLUG_OK } from "./content-form";
import { gcall, type Issue, type LanguageCfg } from "./gapi";

/** Yangi qoida: asosiy ma'lumot, so'ng muharrirga o'tadi. Muallif/holat/ID serverda belgilanadi. */
export function NewRuleForm({ languages, base }: { languages: LanguageCfg[]; base: string }) {
  const t = useTranslations("staff.grammar.new");
  const tg = useTranslations("staff.grammar");
  const router = useRouter();
  const enabled = languages.filter((l) => l.enabled);
  const [lang, setLang] = useState(enabled[0]?.code ?? "");
  const cfg = enabled.find((l) => l.code === lang);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [provenance, setProvenance] = useState("ORIGINAL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [issues, setIssues] = useState<Issue[]>([]);

  const effSlug = slugTouched ? slug : slugify(title);
  const effCat = category || cfg?.categories[0]?.id || "";
  const slugErr = effSlug && !SLUG_OK.test(effSlug) ? t("slugErr") : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!cfg || slugErr || !title.trim() || !effSlug) return;
    setBusy(true);
    setError("");
    setIssues([]);
    const res = await gcall<{ ruleId: string }>("POST", "/staff/grammar/manage/rules", {
      lang,
      slug: effSlug,
      category: effCat,
      provenance,
      ...(cfg.levelSystem !== "none" && level ? { level: { system: cfg.levelSystem, value: level } } : {}),
      content: { title: title.trim() },
    });
    setBusy(false);
    if (res.ok) router.push(`${base}/${res.data.ruleId}`);
    else {
      setError(res.message);
      setIssues(res.issues);
    }
  }

  if (!enabled.length) return <p className="rounded-card bg-surface p-4 ring-1 ring-inset ring-line/70 shadow-card max:border-[3px] max:border-fg max:ring-0">{t("noLang")}</p>;

  return (
    <form onSubmit={submit} className="max-w-xl space-y-5 rounded-card bg-surface p-4 ring-1 ring-inset ring-line/70 shadow-card max:border-[3px] max:border-fg max:ring-0 sm:p-6" aria-label={tg("newRule")}>
      <Field label={t("lang")}>
        <select className={inputCls} value={lang} onChange={(e) => { setLang(e.target.value); setCategory(""); setLevel(""); }}>
          {enabled.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
        </select>
      </Field>
      <Field label={t("title")}>
        <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
      </Field>
      <Field label={t("slug")} error={slugErr} hint={t("slugHint")}>
        <input className={inputCls} value={effSlug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} required />
      </Field>
      <Field label={t("category")}>
        <select className={inputCls} value={effCat} onChange={(e) => setCategory(e.target.value)}>
          {cfg?.categories.map((c) => <option key={c.id} value={c.id}>{c.title.uz ?? c.id}</option>)}
        </select>
      </Field>
      {cfg && cfg.levelSystem !== "none" && (
        <Field label={t("level", { system: cfg.levelSystem.toUpperCase() })}>
          <select className={inputCls} value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">—</option>
            {(cfg.levelSystem === "jlpt" ? ["N5", "N4", "N3", "N2", "N1"] : ["A1", "A2", "B1", "B2", "C1", "C2"]).map((l) => <option key={l}>{l}</option>)}
          </select>
        </Field>
      )}
      <Field label={t("provenance")} hint={t("provenanceHint")}>
        <select className={inputCls} value={provenance} onChange={(e) => setProvenance(e.target.value)}>
          <option value="ORIGINAL">{t("original")}</option>
          <option value="EXTERNAL">{t("external")}</option>
          <option value="MIXED">{t("mixed")}</option>
        </select>
      </Field>
      {error && <p role="alert" className="rounded-[14px] bg-danger/10 p-4 text-danger-700 max:rounded-none max:border-2 max:border-fg text-small font-semibold">{error}</p>}
      {issues.length > 0 && <ul className="list-disc pl-5">{issues.map((i, k) => <li key={k}>{i.path}: {i.message}</li>)}</ul>}
      <button type="submit" className={primaryBtn} disabled={busy || !!slugErr || !title.trim()}>{busy ? t("creating") : t("submit")}</button>
    </form>
  );
}
