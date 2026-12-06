import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeSkeleton } from "@/features/student/home-v2/HomeSkeleton";
import { HomeV2 } from "@/features/student/home-v2/HomeV2";

export const metadata: Metadata = {
  title: "Talaba sahifasi",
  robots: { index: false },
};

export default function StudentPage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeV2 />
    </Suspense>
  );
}
