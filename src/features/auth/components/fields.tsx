"use client";

import { useTranslations } from "next-intl";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { UI_V2 } from "@/config/flags";
import { cn } from "@/lib/cn";

/**
 * UI_V2 (Qism 7.5): oq karta ichida yirik, yumshoq maydonlar; xato maydon ostida qizil matn. Mantiq o'zgarmaydi —
 * faqat sinflar bayroqqa qarab tanlanadi.
 */
const V2 = {
  input:
    "h-14 w-full rounded-[14px] bg-surface-2 px-4 text-body text-fg outline-none ring-1 ring-inset ring-line transition-shadow placeholder:text-fg-subtle focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent" +
    // Maksimalizm (M6.4): 3px ink ramka, qattiq soya; fokusda soya cobalt rangga o'tadi
    " max:border-[3px] max:border-fg max:bg-surface max:shadow-[var(--max-shadow-sm)] max:ring-0 max:focus:ring-0 max:focus:bg-brand-50 max:focus:shadow-[4px_4px_0_0_var(--color-accent)]",
  inputErr: "bg-danger/5 ring-2 ring-danger max:ring-0 max:shadow-[4px_4px_0_0_var(--color-danger)]",
  label: "mb-1.5 block text-small font-semibold text-fg",
  error: "mt-1.5 flex items-center gap-1.5 text-small font-medium text-danger-700 max-shake",
  hint: "mt-1.5 text-small text-fg-muted",
};

const INPUT_V1 =
  "w-full border-[3px] border-ink bg-white px-4 py-3.5 text-[17px] leading-tight shadow-[4px_4px_0_0_var(--color-ink)] outline-none transition-[box-shadow,background-color,transform] placeholder:text-ink/40 focus:-translate-x-0.5 focus:-translate-y-0.5 focus:bg-acid/25 focus:shadow-[6px_6px_0_0_var(--color-cobalt)]";

const INPUT = UI_V2 ? V2.input : INPUT_V1;
const INPUT_ERR = UI_V2 ? V2.inputErr : "bg-tomato/15";
const LABEL = UI_V2 ? V2.label : "label mb-2 block";
const HINT = UI_V2 ? V2.hint : "mt-2 text-sm text-ink/70";

export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  if (!children) return null;
  if (UI_V2) {
    return (
      <p id={id} role="alert" className={V2.error}>
        {children}
      </p>
    );
  }
  return (
    <p id={id} role="alert" className="label mt-2.5 inline-block border-[3px] border-ink bg-tomato px-2.5 py-1 normal-case tracking-normal">
      {children}
    </p>
  );
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
};

export function Field({ label, error, hint, className, id, ...input }: FieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <label htmlFor={fid} className={LABEL}>
        {label}
      </label>
      <input
        id={fid}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined}
        className={cn(INPUT, error && INPUT_ERR)}
        {...input}
      />
      {hint && !error && (
        <p id={`${fid}-hint`} className={HINT}>
          {hint}
        </p>
      )}
      <FieldError id={`${fid}-err`}>{error}</FieldError>
    </div>
  );
}

export function PasswordField({ label, error, hint, className, id, ...input }: FieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  const [shown, setShown] = useState(false);
  const t = useTranslations("auth.field");
  return (
    <div className={className}>
      <label htmlFor={fid} className={LABEL}>
        {label}
      </label>
      <div className="relative">
        <input
          id={fid}
          type={shown ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fid}-err` : undefined}
          className={cn(INPUT, "pr-[84px]", error && INPUT_ERR)}
          {...input}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-label={shown ? t("hideAria") : t("showAria")}
          className={
            UI_V2
              ? "tap absolute right-2 top-1/2 -translate-y-1/2 rounded-[10px] px-3 py-2 text-small font-semibold text-accent hover:bg-surface-2"
              : "label absolute right-2 top-1/2 -translate-y-1/2 border-2 border-ink bg-paper px-2 py-1.5 hover:bg-acid"
          }
        >
          {shown ? t("hide") : t("show")}
        </button>
      </div>
      {hint && !error && <p className={HINT}>{hint}</p>}
      <FieldError id={`${fid}-err`}>{error}</FieldError>
    </div>
  );
}

export function Checkbox({
  label,
  className,
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> & { label: ReactNode; className?: string }) {
  if (UI_V2) {
    return (
      <label className={cn("inline-flex min-h-11 cursor-pointer select-none items-center gap-2.5 text-small font-medium", className)}>
        <input type="checkbox" className="size-5 rounded-[6px] accent-[var(--color-brand-600)]" {...input} />
        {label}
      </label>
    );
  }
  return (
    <label className={cn("group inline-flex cursor-pointer select-none items-center gap-3", className)}>
      <input type="checkbox" className="peer sr-only" {...input} />
      <span
        aria-hidden
        className="grid size-7 shrink-0 place-items-center border-[3px] border-ink bg-white shadow-[3px_3px_0_0_var(--color-ink)] transition peer-checked:bg-acid peer-checked:[&>svg]:opacity-100 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-3 peer-focus-visible:outline-cobalt"
      >
        <svg viewBox="0 0 24 24" className="size-5 opacity-0 transition-opacity">
          <path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="square" />
        </svg>
      </span>
      <span className="font-medium">{label}</span>
    </label>
  );
}

/** Forma tugmasi: Button.tsx bilan bir xil ko'rinish, yuborilayotganda band. */
export function SubmitButton({ children, pending, className }: { children: ReactNode; pending?: boolean; className?: string }) {
  const t = useTranslations("auth.field");
  if (UI_V2) {
    return (
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className={cn(
          "inline-flex h-14 w-full items-center justify-center gap-2 rounded-btn bg-brand-300 text-body font-semibold text-fg-on-brand shadow-[0_3px_0_var(--color-brand-500)] transition-transform active:translate-y-[2px] active:shadow-[0_1px_0_var(--color-brand-500)] disabled:cursor-wait disabled:opacity-70",
          className,
        )}
      >
        {pending ? t("wait") : children}
      </button>
    );
  }
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className={cn(
        "group inline-flex w-full items-center justify-center gap-2.5 border-[3px] border-ink bg-acid px-7 py-4 font-display text-[17px] font-black uppercase tracking-tight text-ink",
        "[font-variation-settings:'wdth'_110] shadow-[5px_5px_0_0_var(--color-ink)] transition-[transform,box-shadow] duration-150 ease-out",
        "hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_var(--color-ink)]",
        "active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_0_var(--color-ink)]",
        "disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-[5px_5px_0_0_var(--color-ink)]",
        className,
      )}
    >
      {pending ? t("wait") : children}
    </button>
  );
}

/** Formaning umumiy xatosi (maydonga tegishli bo'lmagan). */
export function FormAlert({ children }: { children?: ReactNode }) {
  if (!children) return null;
  if (UI_V2) {
    return (
      <div role="alert" className="rounded-[14px] bg-danger/10 px-4 py-3 text-small font-medium text-danger-700">
        {children}
      </div>
    );
  }
  return (
    <div role="alert" className="border-[3px] border-ink bg-tomato px-4 py-3 font-semibold shadow-[4px_4px_0_0_var(--color-ink)]">
      {children}
    </div>
  );
}
