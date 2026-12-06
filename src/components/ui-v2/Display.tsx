import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

/* Kichik ko'rsatkich komponentlari: StatPill, Badge, Avatar, Skeleton, SectionHeader, EmptyState. */

const MAX_STICKER = { fg: "max:bg-surface", streak: "max:bg-danger", coin: "max:bg-tint-sun", xp: "max:bg-accent max:text-fg-inverse" } as const;

/** Sarlavhadagi ko'rsatkich: 🔥 streak, tangalar, XP. `tone` — ikonka rangi. */
export function StatPill({
  icon,
  value,
  label,
  tone = "fg",
  className,
}: {
  icon: IconName;
  value: ReactNode;
  /** Ekran o'quvchi uchun to'liq ma'no: "5 kunlik seriya" */
  label: string;
  tone?: "fg" | "streak" | "coin" | "xp";
  className?: string;
}) {
  const color = { fg: "text-fg-muted", streak: "text-[#F97316]", coin: "text-warning", xp: "text-accent" }[tone];
  return (
    <span className={cn("inline-flex h-9 items-center gap-1.5 rounded-full bg-surface px-3 text-small font-bold text-fg ring-1 ring-inset ring-line max:rounded-none max:ring-2 max:shadow-[var(--max-shadow-sm)]", className)}>
      {/* Maksimalizm: ikonka kichik stiker ichida (M2.3) */}
      <span className={cn("inline-grid place-items-center max:-ml-1 max:size-6 max:-rotate-[4deg] max:border-2 max:border-fg max:text-fg", MAX_STICKER[tone])}>
        <Icon name={icon} size={18} filled className={cn(color, "max:text-current")} />
      </span>
      <span aria-hidden>{value}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export type BadgeTone = "neutral" | "brand" | "accent" | "success" | "warning" | "danger" | "premium";

export function Badge({ tone = "neutral", icon, children, className }: { tone?: BadgeTone; icon?: IconName; children: ReactNode; className?: string }) {
  const map: Record<BadgeTone, string> = {
    neutral: "bg-surface-2 text-fg-muted",
    brand: "bg-brand-100 text-brand-800",
    accent: "bg-tint-sky text-ink-sky",
    success: "bg-tint-mint text-ink-mint",
    warning: "bg-tint-sun text-ink-sun",
    danger: "bg-tint-rose text-ink-rose",
    premium: "bg-tint-lilac text-ink-lilac",
  };
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-caption font-semibold max:rounded-none max:border-2 max:border-fg max:max-label max:h-7", map[tone], className)}>
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  );
}

const AVATAR_BG = ["bg-tint-mint text-ink-mint", "bg-tint-sky text-ink-sky", "bg-tint-sun text-ink-sun", "bg-tint-lilac text-ink-lilac", "bg-tint-peach text-ink-peach", "bg-tint-rose text-ink-rose"];

/** Rasm bo'lmasa — ism bosh harflari, rang ism bo'yicha barqaror tanlanadi. */
export function Avatar({ name, src, size = 40, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?";
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- foydalanuvchi avatari: o'lcham kichik, manba server
    <img data-round src={src} alt={name} width={size} height={size} className={cn("shrink-0 rounded-full object-cover max:ring-2 max:ring-fg", className)} style={{ width: size, height: size }} />
  ) : (
    <span
      data-round
      role="img"
      aria-label={name}
      className={cn("inline-grid shrink-0 place-items-center rounded-full font-bold max:ring-2 max:ring-fg", AVATAR_BG[h % AVATAR_BG.length], className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    >
      {initials}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse rounded-[12px] bg-surface-2 max:rounded-none max:bg-[repeating-linear-gradient(135deg,var(--color-surface-2)_0_10px,var(--color-canvas)_10px_20px)]",
        className,
      )}
    />
  );
}

/** Bo'lim sarlavhasi: "O'yin kategoriyalari  >" — ixtiyoriy "Barchasi" havolasi bilan. */
export function SectionHeader({ title, action, className }: { title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 className="text-h2 text-fg">{title}</h2>
      {action && <div className="shrink-0 text-small font-semibold text-brand-700">{action}</div>}
    </div>
  );
}

/** Bo'sh holat: illyustratsiya/ikonka + sarlavha + matn + harakat. "Tez orada" o'rniga foydali yo'l ko'rsatadi. */
export function EmptyState({
  icon = "info",
  art,
  title,
  text,
  action,
  className,
}: {
  icon?: IconName;
  art?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-card bg-surface px-6 py-10 text-center ring-1 ring-inset ring-line max:border-[3px] max:border-fg max:shadow-card max:ring-0", className)}>
      {art ?? (
        <span className="max-pop mb-4 inline-grid size-16 place-items-center rounded-full bg-brand-50 text-brand-700 max:-rotate-3 max:rounded-none max:border-[3px] max:border-fg max:bg-brand-300 max:text-fg max:shadow-[var(--max-shadow-sm)]">
          <Icon name={icon} size={30} />
        </span>
      )}
      <h3 className="text-h2 text-fg">{title}</h3>
      {text && <p className="mt-2 max-w-sm text-small text-fg-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
