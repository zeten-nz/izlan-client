import type { Metadata } from "next";
import { Suspense } from "react";
import { UI_V2 } from "@/config/flags";
import { StudentHome } from "@/features/student/StudentHome";
import { HomeSkeleton } from "@/features/student/home-v2/HomeSkeleton";
import { HomeV2 } from "@/features/student/home-v2/HomeV2";

export const metadata: Metadata = {
  title: "Talaba sahifasi",
  robots: { index: false },
};

export default function StudentPage() {
  if (UI_V2) {
    return (
      <Suspense fallback={<HomeSkeleton />}>
        <HomeV2 />
      </Suspense>
    );
  }
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center label">Yuklanmoqda...</div>}>
      <StudentHome />
    </Suspense>
  );
}
