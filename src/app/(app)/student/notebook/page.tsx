import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { NotebookPage } from "@/features/notebook/NotebookPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notebook");
  return { title: t("metaTitle"), robots: { index: false } };
}

export default function Page({ searchParams }: { searchParams: Promise<{ bolim?: string }> }) {
  return (
    <Suspense fallback={<div className="label grid min-h-[60vh] place-items-center" role="status" aria-busy="true" />}>
      <NotebookContent searchParams={searchParams} />
    </Suspense>
  );
}

async function NotebookContent({ searchParams }: { searchParams: Promise<{ bolim?: string }> }) {
  const { bolim } = await searchParams;
  return <NotebookPage section={bolim} />;
}
