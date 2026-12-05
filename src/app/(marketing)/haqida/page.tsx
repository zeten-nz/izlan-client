import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UI_V2 } from "@/config/flags";
import { AboutV2 } from "@/features/guest/AboutV2";

export const metadata: Metadata = {
  title: "Izlan haqida — narxlar, savollar",
  description: "Izlan qanday ishlaydi: daraja testi, shaxsiy reja, kunlik darslar. Narxlar, ustozlar uchun imkoniyatlar va ko‘p so‘raladigan savollar.",
  alternates: { canonical: "/haqida" },
};

/** Eski landing o'rniga (Qism 7.4). UI_V2 o'chiq bo'lsa — landing "/" da, bu sahifa yo'q. */
export default function Page() {
  if (!UI_V2) notFound();
  return <AboutV2 />;
}
