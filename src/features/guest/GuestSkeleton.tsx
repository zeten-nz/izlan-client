import { Skeleton } from "@/components/ui-v2";

export function GuestHomeSkeleton() {
  return (
    <div className="mx-auto max-w-[720px] space-y-6 px-4 py-5 sm:px-6 lg:py-8" aria-busy="true" aria-label="Yuklanmoqda">
      <Skeleton className="h-64 rounded-card" />
      <div className="grid grid-cols-3 gap-3">
        <Skeleton className="h-28 rounded-card" />
        <Skeleton className="h-28 rounded-card" />
        <Skeleton className="h-28 rounded-card" />
      </div>
      <Skeleton className="h-20 rounded-card" />
      <Skeleton className="h-48 rounded-card" />
    </div>
  );
}
