import type { Metadata } from "next";
import { NotFoundView } from "@/components/layout/NotFoundView";
import { SiteShell } from "@/components/layout/SiteShell";
import { NotFoundV2 } from "@/components/layout/NotFoundV2";
import { UI_V2 } from "@/config/flags";

export const metadata: Metadata = { title: "Sahifa topilmadi" };

export default function NotFound() {
  if (UI_V2) return <NotFoundV2 />;
  return (
    <SiteShell>
      <NotFoundView />
    </SiteShell>
  );
}
