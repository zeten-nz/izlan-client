import type { Metadata } from "next";
import { NotFoundV2 } from "@/components/layout/NotFoundV2";

export const metadata: Metadata = { title: "Sahifa topilmadi" };

export default function NotFound() {
  return <NotFoundV2 />;
}
