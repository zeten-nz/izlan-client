"use client";

import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/ui/ErrorState";

/** Ustoz/admin qismi uchun xato chegarasi. */
export default function SegmentError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("staff.nav");
  return <ErrorState error={error} retry={retry} homeHref="/" homeLabel={t("home")} />;
}
