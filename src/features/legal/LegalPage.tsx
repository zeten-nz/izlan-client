import type { ReactNode } from "react";
import { Badge } from "@/components/ui-v2";

/**
 * Huquqiy hujjat sahifasi. DRAFT=true ekan, sahifa tepasida "yurist tasdiqlamagan loyiha" ogohlantirishi turadi
 * va metadata'da noindex. Yurist tasdiqlagach: matn yangilanadi, DRAFT=false, server LEGAL_VERSION yangilanadi.
 */
export const LEGAL_DRAFT = true;

/** To'ldirilishi shart bo'lgan rekvizitlar — real qiymatlarsiz productionga chiqarilmaydi. */
export const PLACEHOLDER = (what: string) => (
  <mark className="rounded bg-warning/25 px-1 font-semibold text-fg" title="To'ldirilishi kerak">
    [{what}]
  </mark>
);

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-[820px] px-4 py-10 sm:px-8 sm:py-14">
      {LEGAL_DRAFT && (
        <div role="note" className="mb-8 rounded-card bg-tint-peach p-4 ring-1 ring-inset ring-line max:rounded-none max:border-[3px] max:border-fg max:ring-0">
          <p className="text-small font-bold">Loyiha</p>
          <p className="mt-1 font-semibold">
            Bu matn yurist tomonidan hali tasdiqlanmagan loyiha. Kvadrat qavsdagi joylar ([…]) real rekvizitlar bilan to&apos;ldirilishi kerak.
          </p>
        </div>
      )}
      <Badge tone="brand">Huquqiy</Badge>
      <h1 className="mt-4 text-display [overflow-wrap:anywhere]">{title}</h1>
      <p className="mt-2 text-small text-fg-muted">Tahrir: {updated}</p>
      <div className="mt-10 space-y-8 text-body leading-relaxed [&_h2]:text-h2 [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ul]:mt-3 [&_ul]:space-y-2">
        {children}
      </div>
    </article>
  );
}
