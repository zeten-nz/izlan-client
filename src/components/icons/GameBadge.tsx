import { Icon, type IconName } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

/**
 * O'yin belgilari (docs/maksimalizm/03-M2, M2.3): XP, tanga, streak, toj, medal, qulf, yulduz, sovg'a — bitta joyda.
 * Standart: yumshoq rangli doira. Maksimalizm (max:): stiker — 2px ink ramka, to'q to'ldirish, −4° burilish, qattiq soya.
 */
export type GameKind = "xp" | "coins" | "streak" | "crown" | "medal" | "lock" | "star" | "gift";

const KIND: Record<GameKind, { icon: IconName; std: string; max: string }> = {
  xp: { icon: "xp", std: "bg-tint-sky text-accent", max: "max:bg-accent max:text-fg-inverse" },
  coins: { icon: "coins", std: "bg-tint-sun text-warning-700", max: "max:bg-tint-sun" },
  streak: { icon: "streak", std: "bg-tint-peach text-[#F97316]", max: "max:bg-danger" },
  crown: { icon: "premium", std: "bg-tint-sun text-warning-700", max: "max:bg-brand-300" },
  medal: { icon: "medal", std: "bg-tint-sky text-ink-sky", max: "max:bg-tint-sky" },
  lock: { icon: "lock", std: "bg-surface-2 text-fg-muted", max: "max:bg-surface" },
  star: { icon: "star", std: "bg-tint-sun text-warning-700", max: "max:bg-tint-sun" },
  gift: { icon: "rewards", std: "bg-tint-rose text-ink-rose", max: "max:bg-tint-rose" },
};

export function GameBadge({ kind, size = 32, label, className }: { kind: GameKind; size?: number; label?: string; className?: string }) {
  const k = KIND[kind];
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full",
        k.std,
        "max:-rotate-[4deg] max:border-2 max:border-fg max:text-fg max:shadow-[var(--max-shadow-sm)]",
        k.max,
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Icon name={k.icon} size={Math.round(size * 0.56)} filled />
    </span>
  );
}

/** Yo'nalish monogrammasi (M2.4): bayroq emas — "En", "Ру", "De"… Faqat Maksimalizmda ko'rsatiladi (Standart'da ikonka). */
const MONO: Record<string, string> = {
  english: "En",
  ingliz: "En",
  russian: "Ру",
  rus: "Ру",
  german: "De",
  nemis: "De",
  turkish: "Tr",
  turk: "Tr",
  korean: "Ko",
  koreys: "Ko",
  arabic: "Ar",
  arab: "Ar",
};

export function monogram(slug: string, title: string) {
  const key = Object.keys(MONO).find((k) => slug.toLowerCase().startsWith(k));
  if (key) return MONO[key];
  const w = title.trim();
  return (w[0]?.toUpperCase() ?? "?") + (w[1]?.toLowerCase() ?? "");
}

export function DirectionMark({ slug, title, className }: { slug: string; title: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-grid size-6 shrink-0 place-items-center border-2 border-current font-max-mono text-[11px] font-bold leading-none", className)}
    >
      {monogram(slug, title)}
    </span>
  );
}
