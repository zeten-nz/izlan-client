import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { apiGet } from "@/server/api";
import type { LanguageCfg, RuleView } from "./gapi";
import { ReviewPanel } from "./ReviewPanel";
import { RuleEditor } from "./RuleEditor";
import { BackToRules } from "./RuleList";
import { Icon } from "@/components/icons/Icon";
import { StaffLoading, StaffPage } from "@/features/staff/ui";

export function GrammarLoading() {
  return <StaffLoading />;
}

/** Bitta qoida sahifasi (Teacher/Admin umumiy). Server har bir amalni qayta tekshiradi; bu yerda faqat ko'rsatish. */
export async function RulePage({ ruleId, rev, role, base }: { ruleId: string; rev?: string; role: "TEACHER" | "ADMIN"; base: string }) {
  const t = await getTranslations("staff.grammar");
  const [rule, languages] = await Promise.all([
    apiGet<RuleView>(`/staff/grammar/manage/rules/${encodeURIComponent(ruleId)}`),
    apiGet<LanguageCfg[]>("/staff/grammar/languages"),
  ]);
  const lang = languages.find((l) => l.code === rule.lang);
  const revision = (rev && rule.revisions.find((r) => r.id === rev)) || rule.revisions.find((r) => r.explanationLang === "uz");
  if (!lang || !revision) notFound();
  const title = (revision.content.title as string) || rule.slug;
  return (
    <StaffPage wide>
      <BackToRules base={base} className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1 rounded-[12px] px-2 text-small font-semibold text-fg-muted hover:bg-surface-2 hover:text-fg max:rounded-none">
        <Icon name="chevron-left" size={18} />
        {t("rules")}
      </BackToRules>
      <h1 className="text-display break-words">{title}</h1>
      <div className={role === "ADMIN" ? "mt-6 grid gap-8 2xl:grid-cols-[1fr_380px]" : "mt-6"}>
        <RuleEditor key={`${revision.id}:${revision.rev}:${revision.status}`} rule={rule} revision={revision} lang={lang} role={role} base={base} />
        {role === "ADMIN" && <ReviewPanel key={`${revision.id}:${revision.status}:${rule.hidden}`} rule={rule} revision={revision} />}
      </div>
    </StaffPage>
  );
}
