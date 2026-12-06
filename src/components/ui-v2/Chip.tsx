import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

/** Kichik tanlov chipi (filtr, tab o'rnida). `selected` — aria-pressed. */
export function Chip({
  selected,
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; icon?: IconName }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-small font-semibold transition-colors max:rounded-none max:border-2 max:border-fg",
        selected ? "bg-fg text-fg-inverse" : "bg-surface text-fg-muted ring-1 ring-inset ring-line hover:text-fg max:text-fg max:ring-0 max:hover:bg-brand-100",
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}

/**
 * Katta kategoriya chipi (Ziyoly O'rganish: "Mantiqiy matematika", "Ingliz tili" kartochkalari): ikonka/rasm ustida,
 * nom pastda. Tanlangani — brend rangli ramka va och fon.
 */
export function CategoryChip({
  selected,
  icon,
  art,
  label,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; icon?: IconName; art?: ReactNode; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "flex h-[100px] w-[120px] shrink-0 flex-col items-start justify-between rounded-[16px] p-3 text-left transition-[box-shadow,background-color] max:rounded-none",
        selected
          ? "bg-brand-50 shadow-[inset_0_0_0_2px_var(--color-brand-500),0_3px_0_var(--color-brand-500)] max:bg-brand-300 max:shadow-[inset_0_0_0_3px_var(--color-fg),4px_4px_0_var(--color-fg)]"
          : "bg-surface shadow-[inset_0_0_0_1px_var(--color-line),0_3px_0_var(--color-line)] hover:bg-surface-2 max:shadow-[inset_0_0_0_2px_var(--color-fg),3px_3px_0_var(--color-fg)]",
        className,
      )}
      {...rest}
    >
      <span className={cn("inline-flex size-9 items-center justify-center", selected ? "text-brand-700 max:text-fg" : "text-fg-muted max:text-fg")}>
        {art ?? (icon && <Icon name={icon} size={30} />)}
      </span>
      <span className={cn("line-clamp-2 text-small font-semibold leading-tight max:font-bold", selected ? "text-brand-800 max:text-fg" : "text-fg")}>{label}</span>
    </button>
  );
}

/** Gorizontal aylantiriladigan qator (chiplar, kartalar). Ekran chetigacha chiqadi, skroll chizig'i yashirin. */
export function ScrollRow({ className, children, label }: { className?: string; children: ReactNode; label?: string }) {
  return (
    <div
      role={label ? "group" : undefined}
      aria-label={label}
      className={cn("no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 sm:-mx-0 sm:px-0 [&>*]:snap-start", className)}
    >
      {children}
    </div>
  );
}
