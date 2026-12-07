import type { Metadata } from "next";
import { NotFoundSwitch } from "@/components/layout/NotFoundSwitch";

export const metadata: Metadata = { title: "Sahifa topilmadi" };

export default function NotFound() {
  return <NotFoundSwitch />;
}
