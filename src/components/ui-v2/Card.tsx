import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Oddiy oq karta: 20px burchak, yumshoq soya. `interactive` — bosiladigan karta (havola ichida). */
export function Card({
  className,
  interactive,
  padded = true,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { interactive?: boolean; padded?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-card bg-surface shadow-card ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:ring-0",
        padded && "p-4 sm:p-5",
        interactive &&
          "transition-[transform,box-shadow] duration-150 hover:shadow-raised active:scale-[0.99] max:hover:-translate-x-0.5 max:hover:-translate-y-0.5 max:active:scale-100 max:active:translate-x-1 max:active:translate-y-1 max:active:shadow-none",
        className,
      )}
      {...rest}
    />
  );
}

export type Tint = "mint" | "sky" | "sun" | "lilac" | "peach" | "rose";

/** Pastel fon + o'sha rangning to'q matni. Bo'limlarni rang bilan ajratish uchun (Reyting — mint, Musobaqa — sky…). */
export const TINT: Record<Tint, { bg: string; ink: string; btn: string }> = {
  mint: { bg: "bg-tint-mint", ink: "text-ink-mint", btn: "bg-ink-mint" },
  sky: { bg: "bg-tint-sky", ink: "text-ink-sky", btn: "bg-ink-sky" },
  sun: { bg: "bg-tint-sun", ink: "text-ink-sun", btn: "bg-ink-sun" },
  lilac: { bg: "bg-tint-lilac", ink: "text-ink-lilac", btn: "bg-ink-lilac" },
  peach: { bg: "bg-tint-peach", ink: "text-ink-peach", btn: "bg-ink-peach" },
  rose: { bg: "bg-tint-rose", ink: "text-ink-rose", btn: "bg-ink-rose" },
};

/**
 * Bo'lim/promo kartasi (Ziyoly "Reyting", "Musobaqa" kartalari tuzilmasi): pastel fon, rangli sarlavha, qisqa matn,
 * pastda tugma, o'ng tomonda illyustratsiya. Illyustratsiya kartadan chiqib turmaydi (overflow yashirin).
 */
export function PromoCard({
  tint = "mint",
  eyebrow,
  title,
  text,
  action,
  art,
  className,
}: {
  tint?: Tint;
  eyebrow?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  /** Odatda <Button> yoki <Button asChild><Link/></Button> */
  action?: ReactNode;
  /** Illyustratsiya (img/svg). Mobilda o'ng pastki burchakka joylashadi. */
  art?: ReactNode;
  className?: string;
}) {
  const t = TINT[tint];
  return (
    <section className={cn("relative isolate overflow-hidden rounded-card p-5 sm:p-6 max:border-[3px] max:border-fg max:shadow-card", t.bg, className)}>
      <div className={cn("relative z-10", art && "max-w-[62%]")}>
        {eyebrow && <div className="mb-2">{eyebrow}</div>}
        <h3 className={cn("text-h1", t.ink)}>{title}</h3>
        {text && <p className="mt-2 text-small text-fg sm:text-body">{text}</p>}
        {action && <div className="mt-5">{action}</div>}
      </div>
      {art && (
        <div className="pointer-events-none absolute inset-y-0 right-0 z-0 flex w-[42%] items-end justify-end" aria-hidden>
          {art}
        </div>
      )}
    </section>
  );
}
