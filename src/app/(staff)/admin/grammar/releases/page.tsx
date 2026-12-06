import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ReleasePanel, type Activation, type ReleaseRow, type Status } from "@/features/grammar-admin/ReleasePanel";
import { GrammarLoading } from "@/features/grammar-admin/RulePage";
import { PageHeader, StaffPage } from "@/features/staff/ui";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.grammar");
  return { title: t("admin.releasesMeta"), robots: { index: false } };
}

async function Releases() {
  await requireRole("ADMIN");
  const t = await getTranslations("staff.grammar");
  const [status, releases, activations] = await Promise.all([
    apiGet<Status>("/admin/grammar/release-status"),
    apiGet<ReleaseRow[]>("/admin/grammar/releases"),
    apiGet<Activation[]>("/admin/grammar/activations"),
  ]);
  return (
    <StaffPage>
      <PageHeader
        back={{ href: "/admin/grammar", label: t("rules") }}
        title={t("releasesBtn")}
        description={t("admin.releasesDesc")}
      />
      <ReleasePanel status={status} releases={releases} activations={activations} />
    </StaffPage>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<GrammarLoading />}>
      <Releases />
    </Suspense>
  );
}
