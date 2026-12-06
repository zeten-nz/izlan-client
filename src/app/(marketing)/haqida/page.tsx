import type { Metadata } from "next";
import { AboutV2 } from "@/features/guest/AboutV2";

export const metadata: Metadata = {
  title: "Izlan haqida — narxlar, savollar",
  description: "Izlan qanday ishlaydi: daraja testi, shaxsiy reja, kunlik darslar. Narxlar, ustozlar uchun imkoniyatlar va ko‘p so‘raladigan savollar.",
  alternates: { canonical: "/haqida" },
};

/** Eski landing o'rniga (Qism 7.4). */
export default function Page() {
  return <AboutV2 />;
}
