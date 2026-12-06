import type { Metadata } from "next";
import { Suspense } from "react";
import { ReleasePanel, type Activation, type ReleaseRow, type Status } from "@/features/grammar-admin/ReleasePanel";
import { GrammarLoading } from "@/features/grammar-admin/RulePage";
import { PageHeader, StaffPage } from "@/features/staff/ui";
import { apiGet } from "@/server/api";
import { requireRole } from "@/server/session";

export const metadata: Metadata = { title: "Admin: grammatika release'lari", robots: { index: false } };

async function Releases() {
  await requireRole("ADMIN");
  const [status, releases, activations] = await Promise.all([
    apiGet<Status>("/admin/grammar/release-status"),
    apiGet<ReleaseRow[]>("/admin/grammar/releases"),
    apiGet<Activation[]>("/admin/grammar/activations"),
  ]);
  return (
    <StaffPage>
      <PageHeader
        back={{ href: "/admin/grammar", label: "Qoidalar" }}
        title="Relizlar"
        description="Tasdiqlangan qoidalardan reliz nomzodi yaratiladi; o'quvchilarga faqat aktiv reliz ko'rinadi."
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
