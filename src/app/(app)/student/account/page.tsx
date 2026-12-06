import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileV2 } from "@/features/profile-v2/ProfileV2";

export const metadata: Metadata = { title: "Profil", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="grid min-h-[60vh] place-items-center text-small text-fg-muted">Yuklanmoqda...</div>}>
      <ProfileV2 />
    </Suspense>
  );
}
