"use client";

import { useTranslations } from "next-intl";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { V2_FIELD } from "./field-classes";

export { V2_FIELD };

const INPUT = V2_FIELD.input;
const INPUT_ERR = V2_FIELD.inputErr;
const LABEL = V2_FIELD.label;
const HINT = V2_FIELD.hint;

export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className={V2_FIELD.error}>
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
          className="tap absolute right-2 top-1/2 -translate-y-1/2 rounded-[10px] px-3 py-2 text-small font-semibold text-accent hover:bg-surface-2"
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
  return (
    <label className={cn("inline-flex min-h-11 cursor-pointer select-none items-center gap-2.5 text-small font-medium", className)}>
      <input type="checkbox" className="size-5 rounded-[6px] accent-[var(--color-brand-600)]" {...input} />
      {label}
    </label>
  );
}

/** Forma tugmasi: Button.tsx bilan bir xil ko'rinish, yuborilayotganda band. */
export function SubmitButton({ children, pending, className }: { children: ReactNode; pending?: boolean; className?: string }) {
  const t = useTranslations("auth.field");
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

/** Formaning umumiy xatosi (maydonga tegishli bo'lmagan). */
export function FormAlert({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <div role="alert" className="rounded-[14px] bg-danger/10 px-4 py-3 text-small font-medium text-danger-700">
      {children}
    </div>
  );
}
