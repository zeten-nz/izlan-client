import { Skeleton } from "@/components/ui-v2";

/** Asosiy sahifa yuklanayotganda — haqiqiy joylashuv shaklida (sakrashsiz). */
export function HomeSkeleton() {
  return (
    <div className="mx-auto max-w-[720px] space-y-6 px-4 py-5 sm:px-6 lg:py-8" aria-busy="true" aria-label="Yuklanmoqda">
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-48" />
      </div>
      <Skeleton className="h-52 rounded-card" />
      <Skeleton className="h-28 rounded-card" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-36 rounded-card" />
        <Skeleton className="h-36 rounded-card" />
      </div>
      <Skeleton className="h-44 rounded-card" />
    </div>
  );
}
