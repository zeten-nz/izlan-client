import { cn } from "@/lib/cn";

const SEGMENTS = "repeating-linear-gradient(90deg, transparent 0 calc(10% - 2px), var(--color-fg) calc(10% - 2px) 10%)";

const clamp = (v: number) => Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0));

/** Gorizontal progress chizig'i. `label` — ekran o'quvchi uchun ("A1 daraja jarayoni"). */
export function ProgressBar({
  value,
  label,
  tone = "brand",
  size = "md",
  className,
}: {
  /** 0–100 */
  value: number;
  label: string;
  tone?: "brand" | "accent" | "success" | "warning";
  size?: "sm" | "md";
  className?: string;
}) {
  const v = clamp(value);
  const fill = { brand: "bg-brand-500", accent: "bg-accent", success: "bg-success", warning: "bg-warning" }[tone];
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      className={cn(
        "relative w-full overflow-hidden rounded-full bg-surface-2 max:rounded-none max:border-2 max:border-fg max:bg-surface",
        size === "sm" ? "h-1.5 max:h-2.5" : "h-2.5 max:h-4",
        className,
      )}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500 ease-out max:rounded-none", fill, tone === "brand" && "max:bg-brand-300")} style={{ width: `${v}%` }} />
      {/* Maksimalizm: 10 bo'lakli segmentlar */}
      <span aria-hidden className="pointer-events-none absolute inset-0 hidden max:block" style={{ backgroundImage: SEGMENTS }} />
    </div>
  );
}

/** Doiraviy progress (kunlik maqsad). Markazda ixtiyoriy matn. */
export function ProgressRing({
  value,
  label,
  size = 64,
  stroke = 7,
  children,
  className,
}: {
  value: number;
  label: string;
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
  className?: string;
}) {
  const v = clamp(value);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-surface-2)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-brand-500)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center text-small font-bold">{children}</div>}
    </div>
  );
}
