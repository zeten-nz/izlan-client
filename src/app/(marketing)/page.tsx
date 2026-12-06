import { Suspense } from "react";
import { GuestHome } from "@/features/guest/GuestPages";
import { GuestHomeSkeleton } from "@/features/guest/GuestSkeleton";

export default function LandingPage() {
  return (
    <Suspense fallback={<GuestHomeSkeleton />}>
      <GuestHome />
    </Suspense>
  );
}
