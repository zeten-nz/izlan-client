import type { Metadata } from "next";
import { Suspense } from "react";
import { UI_V2 } from "@/config/flags";
import { AccountPage } from "@/features/profile/pages";
import { ProfileV2 } from "@/features/profile-v2/ProfileV2";

export const metadata: Metadata = { title: "Profil", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="label grid min-h-[60vh] place-items-center">Yuklanmoqda...</div>}>
      {UI_V2 ? <ProfileV2 /> : <AccountPage />}
    </Suspense>
  );
}
