"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { DropdownMenu } from "radix-ui";
import { useCallback, useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Button, Dialog } from "@/components/ui-v2";
import { V2_FIELD } from "@/features/auth/components/field-classes";
import { cn } from "@/lib/cn";

/*
 * Ustoz/admin sahifalarining umumiy qismlari (docs/ustoz-admin U3): sahifa konteyneri, sarlavha, "⋯" amal menyusi,
 * tasdiq oynasi, select/textarea maydonlari, sahifalash. Hammasi ui-v2 tokenlari ustida — ikkala mavzuda ishlaydi.
 */

/** Staff sahifa konteyneri: qobiq ichidagi kenglik va chekinishlar bir xil. */
export function StaffPage({ children, className, wide }: { children: ReactNode; className?: string; wide?: boolean }) {
  return <div className={cn("mx-auto w-full px-4 pb-16 pt-5 sm:px-6 lg:px-10 lg:pt-10", wide ? "max-w-[1280px]" : "max-w-[1100px]", className)}>{children}</div>;
}

/**
 * Sahifa sarlavhasi: (orqaga havola) · nom · qisqa izoh · o'ngda asosiy amal(lar).
 * Mobilda amallar sarlavha ostiga tushadi va to'liq kenglikda.
 */
export function PageHeader({
  title,
  description,
  back,
  actions,
  meta,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  /** Nom ostidagi kichik nishonlar (holat, xona…) */
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-6 lg:mb-8", className)}>
      {back && (
        <Link
          href={back.href}
          className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1 rounded-[12px] px-2 text-small font-semibold text-fg-muted hover:bg-surface-2 hover:text-fg max:rounded-none"
        >
          <Icon name="chevron-left" size={18} />
          {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-display break-words">{title}</h1>
          {meta && <div className="mt-2 flex flex-wrap items-center gap-2">{meta}</div>}
          {description && <p className="mt-2 max-w-2xl text-body text-fg-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>}
      </div>
    </header>
  );
}

/** Bo'lim kartasi sarlavhasi bilan (sinf sahifasidagi "Kod", "Sozlamalar"…). */
export function Panel({
  title,
  action,
  children,
  className,
  tone = "default",
  bare,
  ...rest
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: "default" | "brand" | "danger";
  /** Ramkasiz/chekinishsiz (varaq ichida) */
  bare?: boolean;
} & { "aria-label"?: string; "aria-labelledby"?: string }) {
  const id = useId();
  return (
    <section
      aria-labelledby={title ? id : rest["aria-labelledby"]}
      aria-label={title ? undefined : rest["aria-label"]}
      className={cn(
        !bare && "rounded-card p-4 sm:p-5 max:border-[3px] max:border-fg",
        bare ? null : tone === "brand" && "bg-brand-50 ring-1 ring-inset ring-brand-200 max:bg-brand-300 max:ring-0 max:shadow-card",
        !bare && tone === "default" && "bg-surface shadow-card ring-1 ring-inset ring-line/70 max:ring-0",
        !bare && tone === "danger" && "bg-surface ring-1 ring-inset ring-danger/30 max:border-danger max:ring-0",
        className,
      )}
    >
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && (
            <h2 id={id} className="text-h2">
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export type MenuItem =
  | { label: string; icon?: IconName; href?: string; onSelect?: () => void; danger?: boolean; disabled?: boolean; testId?: string }
  | "separator";

/** "⋯" menyusi: ikkinchi darajali va xavfli amallar. Tugma 44px, klaviatura bilan ishlaydi (radix). */
export function ActionMenu({ label, items, className }: { label: string; items: MenuItem[]; className?: string }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "inline-grid size-11 shrink-0 place-items-center rounded-full text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg data-[state=open]:bg-surface-2 data-[state=open]:text-fg",
            "max:rounded-none max:border-2 max:border-fg max:text-fg max:hover:bg-brand-100",
            className,
          )}
        >
          <Icon name="more" size={22} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="v2-root z-[80] min-w-[220px] rounded-[16px] bg-surface p-1.5 font-v2 text-fg shadow-raised ring-1 ring-line outline-none max:rounded-none max:border-[3px] max:border-fg max:shadow-[4px_4px_0_0_var(--color-fg)] max:ring-0"
        >
          {items.map((it, i) =>
            it === "separator" ? (
              <DropdownMenu.Separator key={`sep-${i}`} className="my-1 h-px bg-line max:h-0.5 max:bg-fg" />
            ) : (
              <MenuRow key={it.label} item={it} />
            ),
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function MenuRow({ item }: { item: Exclude<MenuItem, "separator"> }) {
  const cls = cn(
    "flex min-h-11 w-full cursor-pointer select-none items-center gap-3 rounded-[10px] px-3 text-small font-semibold outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-45 max:rounded-none",
    item.danger ? "text-danger-700 data-[highlighted]:bg-danger/10" : "text-fg data-[highlighted]:bg-surface-2 max:data-[highlighted]:bg-brand-100",
  );
  const body = (
    <>
      {item.icon && <Icon name={item.icon} size={18} className={item.danger ? undefined : "text-fg-muted max:text-fg"} />}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
    </>
  );
  if (item.href) {
    return (
      <DropdownMenu.Item asChild disabled={item.disabled} className={cls}>
        <Link href={item.href} data-testid={item.testId}>
          {body}
        </Link>
      </DropdownMenu.Item>
    );
  }
  return (
    <DropdownMenu.Item disabled={item.disabled} onSelect={item.onSelect} className={cls} data-testid={item.testId}>
      {body}
    </DropdownMenu.Item>
  );
}

type ConfirmOpts = { title: string; text?: string; confirm: string; danger?: boolean };

/**
 * Tasdiq oynasi (window.confirm o'rniga): `const [ask, dialog] = useConfirm()` → `if (await ask({...})) ...`;
 * `dialog` JSX'da bir marta joylanadi.
 */
export function useConfirm(): [(o: ConfirmOpts) => Promise<boolean>, ReactNode] {
  const t = useTranslations("staff.common");
  const [opts, setOpts] = useState<ConfirmOpts | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const ask = useCallback((o: ConfirmOpts) => {
    resolver.current?.(false);
    setOpts(o);
    return new Promise<boolean>((res) => {
      resolver.current = res;
    });
  }, []);
  const close = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpts(null);
  };
  const dialog = (
    <Dialog
      open={!!opts}
      onOpenChange={(o) => {
        if (!o) close(false);
      }}
      title={opts?.title ?? ""}
      description={opts?.text}
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            {t("cancel")}
          </Button>
          <Button variant={opts?.danger ? "danger" : "primary"} onClick={() => close(true)} data-testid="confirm-ok">
            {opts?.confirm}
          </Button>
        </>
      }
    />
  );
  return [ask, dialog];
}


/** Select: Field bilan bir xil ko'rinish (balandlik 56px, max: ramka). `compact` — 44px (filtr qatorlari). */
export function SelectField({
  label,
  hint,
  className,
  compact,
  hideLabel,
  children,
  id,
  ...select
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> & { label: string; hint?: ReactNode; className?: string; compact?: boolean; hideLabel?: boolean }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <label htmlFor={fid} className={cn(V2_FIELD.label, hideLabel && "sr-only")}>
        {label}
      </label>
      <div className="relative">
        <select id={fid} className={cn(V2_FIELD.input, "appearance-none pr-11 disabled:opacity-50", compact && "h-11 rounded-[12px] text-small")} {...select}>
          {children}
        </select>
        <Icon name="chevron-down" size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-fg-muted max:text-fg" />
      </div>
      {hint && <p className={V2_FIELD.hint}>{hint}</p>}
    </div>
  );
}

export function TextAreaField({
  label,
  hint,
  className,
  id,
  ...rest
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> & { label: string; hint?: ReactNode; className?: string }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <label htmlFor={fid} className={V2_FIELD.label}>
        {label}
      </label>
      <textarea id={fid} className={cn(V2_FIELD.input, "h-auto min-h-28 py-3 leading-relaxed")} {...rest} />
      {hint && <p className={V2_FIELD.hint}>{hint}</p>}
    </div>
  );
}

/** Qidiruv maydoni (ikonka bilan, 44px). */
export function SearchInput({ label, className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "type"> & { label: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-muted max:text-fg" />
      <input type="search" aria-label={label} className={cn(V2_FIELD.input, "h-11 rounded-[12px] pl-10 text-small")} {...rest} />
    </div>
  );
}

/** Holat chiplari (segment): Hammasi · Nashr · Qoralama. Har chip 44px. */
export function ChipGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("no-scrollbar flex gap-2 overflow-x-auto", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-small font-semibold transition-colors max:rounded-none max:border-2 max:border-fg",
            o.value === value ? "bg-fg text-fg-inverse" : "bg-surface text-fg-muted ring-1 ring-inset ring-line hover:text-fg max:text-fg max:ring-0 max:hover:bg-brand-100",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Sahifalash: oldingi/keyingi + raqamlar (44px). */
export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  const t = useTranslations("staff.common");
  if (pages <= 1) return null;
  const shown = (p: number) => p <= 2 || p >= pages - 1 || Math.abs(p - page) <= 1;
  const nums: (number | "…")[] = [];
  for (let p = 1; p <= pages; p++) {
    if (shown(p) || (shown(p - 1) && shown(p + 1))) nums.push(p);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  const go = (p: number) => {
    onPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const btn =
    "inline-grid h-11 min-w-11 place-items-center rounded-[12px] px-3 text-small font-semibold text-fg ring-1 ring-inset ring-line hover:bg-surface-2 disabled:opacity-40 max:rounded-none max:border-2 max:border-fg max:ring-0";
  return (
    <nav className="mt-6 flex flex-wrap items-center justify-center gap-2" aria-label={t("pages")}>
      <button type="button" className={btn} disabled={page === 1} onClick={() => go(page - 1)} aria-label={t("prevPage")}>
        <Icon name="chevron-left" size={18} />
      </button>
      {nums.map((n, i) =>
        n === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-fg-muted" aria-hidden>
            …
          </span>
        ) : (
          <button key={n} type="button" className={cn(btn, n === page && "bg-fg text-fg-inverse ring-fg hover:bg-fg")} aria-current={n === page ? "page" : undefined} onClick={() => go(n)}>
            {n}
          </button>
        ),
      )}
      <button type="button" className={btn} disabled={page === pages} onClick={() => go(page + 1)} aria-label={t("nextPage")}>
        <Icon name="chevron-right" size={18} />
      </button>
    </nav>
  );
}

/** Sahifa yuklanayotganda (Suspense fallback). */
/** Oddiy markazlashgan «Yuklanmoqda…» (to‘liq ekranli muharrir/taqdimot sahifalari uchun). */
export function LoadingText() {
  const t = useTranslations("staff.common");
  return <div className="grid min-h-[60vh] place-items-center text-small text-fg-muted">{t("loading")}</div>;
}

export function StaffLoading() {
  const t = useTranslations("staff.common");
  return (
    <StaffPage>
      <div aria-busy className="animate-pulse">
        <span className="sr-only">{t("loading")}</span>
        <div className="h-10 w-56 rounded-[12px] bg-surface-2" />
        <div className="mt-3 h-5 w-80 max-w-full rounded-[10px] bg-surface-2" />
        <div className="mt-8 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 rounded-card bg-surface-2" />
          ))}
        </div>
      </div>
    </StaffPage>
  );
}
