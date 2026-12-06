"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Sticker } from "@/components/ui/Sticker";
import { Spot } from "@/components/illustrations/Spot";
import { Badge, Button } from "@/components/ui-v2";
import { UI_V2 } from "@/config/flags";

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

  if (UI_V2) {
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

  return (
    <section role="alert" className="mx-auto max-w-[900px] px-4 py-16 sm:px-8 md:py-24">
      <Sticker tone="tomato" rotate={-3}>
        Xatolik
      </Sticker>
      <h1 className="display-cond mt-6 text-[clamp(32px,5vw,60px)]">Nimadir noto&apos;g&apos;ri ketdi</h1>
      <p className="mt-4 max-w-lg text-xl leading-snug">
        Sahifani yuklab bo&apos;lmadi. Qayta urinib ko&apos;ring — progressingiz saqlangan.
      </p>
      {digest && <p className="label mt-3 text-ink/60">Kod: {digest}</p>}
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="label inline-flex min-h-11 items-center border-[3px] border-ink bg-acid px-4 py-2 shadow-[4px_4px_0_0_var(--color-ink)] focus-visible:outline-[3px] focus-visible:outline-cobalt"
        >
          Qayta urinish
        </button>
        <Link
          href={homeHref}
          className="label inline-flex min-h-11 items-center border-[3px] border-ink bg-white px-4 py-2 shadow-[4px_4px_0_0_var(--color-ink)] focus-visible:outline-[3px] focus-visible:outline-cobalt"
        >
          {homeLabel}
        </Link>
      </div>
    </section>
  );
}
