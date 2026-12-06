import { Slot } from "radix-ui";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

/**
 * Izlan 2.0 tugmasi. "Bosiladigan" his: pastda to'qroq rangli 4px chiziq (soya), bosilganda tugma 2px pastga tushadi
 * (Ziyoly "Boshlash"/"Kirish" tugmalari kabi), lekin qalin qora ramka va qiyshayish yo'q.
 * Maksimalizm (max:): 3px qora ramka, to'g'ri burchak, qattiq soya; bosilganda soyasiga "botadi".
 */
export type ButtonVariant = "primary" | "accent" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-300 text-fg-on-brand shadow-[0_4px_0_var(--color-brand-500)] hover:bg-brand-200 active:shadow-[0_2px_0_var(--color-brand-500)]",
  accent: "bg-accent text-fg-inverse shadow-[0_4px_0_var(--color-accent-600)] hover:brightness-110 active:shadow-[0_2px_0_var(--color-accent-600)]",
  secondary:
    "bg-surface text-fg ring-1 ring-inset ring-line-strong shadow-[0_4px_0_var(--color-line-strong)] hover:bg-surface-2 active:shadow-[0_2px_0_var(--color-line-strong)] max:ring-0",
  ghost: "bg-transparent text-fg hover:bg-surface-2 active:bg-line max:border-transparent max:shadow-none max:active:translate-x-0 max:active:translate-y-0 max:active:bg-surface-2",
  danger: "bg-danger-700 text-fg-inverse shadow-[0_4px_0_#8F1F23] hover:brightness-110 active:shadow-[0_2px_0_#8F1F23]",
};

/** Maksimalizm: barcha variantlarga umumiy shakl (ghost o'zinikini bekor qiladi). */
const MAX =
  "max:rounded-none max:border-[3px] max:border-fg max:shadow-[4px_4px_0_0_var(--color-fg)] max:hover:brightness-100 max:active:translate-x-[4px] max:active:translate-y-[4px] max:active:shadow-none";

const SIZE: Record<ButtonSize, string> = {
  sm: "tap h-9 px-3.5 text-small gap-1.5 rounded-[12px]",
  md: "h-12 px-5 text-body font-semibold gap-2 rounded-btn",
  lg: "h-14 px-6 text-[17px] font-bold gap-2.5 rounded-[16px]",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Butun kenglik (mobil asosiy harakat) */
  block?: boolean;
  loading?: boolean;
  iconLeft?: IconName;
  iconRight?: IconName;
  /** Link (next/link) yoki boshqa elementni tugma ko'rinishida chiqarish */
  asChild?: boolean;
  children?: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  block,
  loading,
  iconLeft,
  iconRight,
  asChild,
  className,
  disabled,
  children,
  type,
  ...rest
}: Props) {
  const Cmp = asChild ? Slot.Root : "button";
  const iconSize = size === "sm" ? 16 : 20;
  const classes = cn(
    "relative inline-flex select-none items-center justify-center whitespace-nowrap font-semibold transition-[transform,box-shadow,background-color,filter] duration-100",
    "active:translate-y-[2px] disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45",
    MAX,
    VARIANT[variant],
    SIZE[size],
    block && "w-full",
    className,
  );
  if (asChild) {
    return (
      <Cmp className={classes} aria-disabled={disabled || loading || undefined} {...rest}>
        {children}
      </Cmp>
    );
  }
  return (
    <button type={type ?? "button"} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? (
        <span className="size-5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
      ) : (
        iconLeft && <Icon name={iconLeft} size={iconSize} />
      )}
      {children}
      {!loading && iconRight && <Icon name={iconRight} size={iconSize} />}
    </button>
  );
}

/** Faqat ikonkali dumaloq tugma (sarlavha, yopish). `label` majburiy — ekran o'quvchi uchun. */
export function IconButton({
  icon,
  label,
  variant = "ghost",
  className,
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & { icon: IconName; label: string; variant?: "ghost" | "secondary" }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full text-fg transition-colors active:scale-95 max:rounded-none",
        variant === "ghost" ? "hover:bg-surface-2" : "bg-surface ring-1 ring-inset ring-line hover:bg-surface-2 max:ring-2",
        className,
      )}
      {...rest}
    >
      <Icon name={icon} size={22} />
    </button>
  );
}
