import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { V2_FIELD } from "@/features/auth/components/field-classes";

/*
 * Staff formalari uchun v2 klass to'plami — eski `features/notebook/ui` (brutalist) yordamchilarining bir xil nomli
 * o'rinbosarlari. Grammatika muharriri, admin bo'limlari shu orqali ikkala mavzuga (std/max) o'tadi; o'quvchi
 * tomonidagi eski komponentlarga tegilmaydi.
 */

/** input/select/textarea: balandlik qat'iy emas (textarea ham shu klassni oladi). */
export const inputCls = V2_FIELD.input.replace("h-14 ", "min-h-12 py-2.5 ") + " disabled:opacity-50";

export const smallBtn =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[12px] bg-surface px-3.5 text-small font-semibold text-fg ring-1 ring-inset ring-line-strong transition-colors hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-40 aria-pressed:bg-fg aria-pressed:text-fg-inverse aria-selected:bg-fg aria-selected:text-fg-inverse max:rounded-none max:border-2 max:border-fg max:ring-0 max:hover:bg-brand-100 max:aria-pressed:bg-fg max:aria-selected:bg-fg";

export const primaryBtn =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-btn bg-brand-300 px-5 text-body font-semibold text-fg-on-brand shadow-[0_4px_0_var(--color-brand-500)] transition-[transform,box-shadow] hover:bg-brand-200 active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-brand-500)] disabled:pointer-events-none disabled:opacity-45 max:rounded-none max:border-[3px] max:border-fg max:shadow-[4px_4px_0_0_var(--color-fg)] max:active:translate-x-[4px] max:active:translate-y-[4px] max:active:shadow-none";

export const dangerBtn =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[12px] bg-surface px-3.5 text-small font-semibold text-danger-700 ring-1 ring-inset ring-danger/40 hover:bg-danger/10 disabled:pointer-events-none disabled:opacity-40 max:rounded-none max:border-2 max:border-danger max:ring-0";

export const labelCls = "text-small font-semibold text-fg";
export const mutedCls = "text-small text-fg-muted";
/** Kichik holat nishoni (Badge bilan bir xil shakl, ixtiyoriy rang klassi bilan). */
export const chipCls = "inline-flex h-7 items-center rounded-full px-2.5 text-caption font-semibold max:rounded-none max:border-2 max:border-fg";

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={V2_FIELD.label}>{label}</span>
      <span className="block">{children}</span>
      {hint && !error ? <span className={V2_FIELD.hint + " block"}>{hint}</span> : null}
      {error ? (
        <span role="alert" className={V2_FIELD.error}>
          {error}
        </span>
      ) : null}
    </label>
  );
}

/** Yuklanish / xato holati (eski notebook LoadState o'rinbosari). */
export function LoadState({ status, error, onRetry }: { status: "loading" | "ready" | "error"; error: string; onRetry: () => void }) {
  const t = useTranslations("staff.common");
  if (status === "loading") {
    return (
      <div role="status" aria-busy className="animate-pulse space-y-3">
        <span className="sr-only">{t("loading")}</span>
        <div className="h-16 rounded-card bg-surface-2" />
        <div className="h-16 rounded-card bg-surface-2" />
      </div>
    );
  }
  if (status === "error") {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-card bg-tint-rose p-4 text-small font-semibold text-ink-rose max:rounded-none max:border-[3px] max:border-fg">
        <span className="min-w-0 flex-1">{error || t("loadFail")}</span>
        <button type="button" onClick={onRetry} className={smallBtn}>
          {t("retry")}
        </button>
      </div>
    );
  }
  return null;
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-card bg-surface px-6 py-8 text-center ring-1 ring-inset ring-line max:border-[3px] max:border-fg max:ring-0">
      <p className="text-h2">{title}</p>
      {children ? <div className="mx-auto mt-2 max-w-xl text-small text-fg-muted">{children}</div> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
