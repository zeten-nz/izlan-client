import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Gallery } from "./Gallery";

export const metadata: Metadata = { title: "UI 2.0 namunalari", robots: { index: false, follow: false } };

/** Izlan 2.0 komponentlar namunasi — faqat dev (production build'da 404). docs/izlan-2.0/02-QISM-1-DIZAYN-TIZIMI.md */
export default function DevUiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Gallery />;
}
