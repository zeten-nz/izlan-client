"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Spot } from "@/components/illustrations/Spot";
import { Badge, Button } from "@/components/ui-v2";

/** Xato chegaralari (error.tsx) uchun umumiy ko'rinish. Texnik tafsilot foydalanuvchiga ko'rsatilmaydi. */
export function ErrorState({
  error,
  retry,
  homeHref,
  homeLabel = "Bosh sahifa",
}: {
  error: unknown;
  retry: () => void;
  homeHref: string;
  homeLabel?: string;
}) {
  useEffect(() => {
    // Kelajakda error tracking (Sentry va h.k.) shu yerga ulanadi
    console.error(error);
  }, [error]);

  const digest = typeof error === "object" && error && "digest" in error ? String((error as { digest?: unknown }).digest ?? "") : "";

  // Izlan 2.0 (M5): sokin karta; Maksimalizmda ui-v2 max: variantlari orqali jasur. v2-root — ildiz xatosi qobiqsiz chiqqanda ham uslub bo'lsin.
  return (
    <div className="v2-root font-v2 text-fg">
      <section role="alert" className="mx-auto max-w-[480px] px-4 py-12 sm:py-20">
        <div className="rounded-card bg-surface p-6 text-center shadow-card ring-1 ring-inset ring-line/70 sm:p-8">
          <Spot name="soon" size={120} className="mx-auto" />
          <Badge tone="danger" className="mt-2">
            Xatolik
          </Badge>
          <h1 className="mt-2 text-h1">Nimadir noto&apos;g&apos;ri ketdi</h1>
          <p className="mt-2 text-body text-fg-muted">Sahifani yuklab bo&apos;lmadi. Qayta urinib ko&apos;ring — progressingiz saqlangan.</p>
          {digest && <p className="mt-2 font-mono text-caption text-fg-subtle">Kod: {digest}</p>}
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Button size="lg" onClick={() => retry()}>
              Qayta urinish
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href={homeHref}>{homeLabel}</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
