import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { GrammarLoading, RulePage } from "@/features/grammar-admin/RulePage";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.grammar");
  return { title: t("teacher.ruleMeta"), robots: { index: false } };
}

type Props = { params: Promise<{ ruleId: string }>; searchParams: Promise<{ rev?: string }> };

async function Rule({ params, searchParams }: Props) {
  await requireRole("TEACHER");
  const [{ ruleId }, { rev }] = await Promise.all([params, searchParams]);
  return <RulePage ruleId={ruleId} rev={rev} role="TEACHER" base="/teacher/grammar" />;
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<GrammarLoading />}>
      <Rule {...props} />
    </Suspense>
  );
}
