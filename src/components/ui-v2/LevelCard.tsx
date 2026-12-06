import Link from "next/link";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { ProgressBar } from "./Progress";

const DOT = ["bg-info", "bg-ink-lilac", "bg-warning", "bg-success", "bg-ink-peach", "bg-accent"];

/**
 * Daraja kartasi (Ziyoly O'rganish: "1 Beginner, 156 ta mavzu, 0%"): raqamli rangli doira, nom, mavzular soni,
 * foiz va progress. Butun karta — havola. `locked` — pullik/yopiq daraja.
 */
export function LevelCard({
  href,
  index,
  code,
  title,
  topics,
  percent,
  locked,
  current,
  className,
}: {
  href: string;
  /** 1, 2, 3… — doiradagi raqam va rang */
  index: number;
  /** "A1" */
  code?: string;
  title: string;
  topics: number;
  percent: number;
  locked?: boolean;
  /** Foydalanuvchining hozirgi darajasi */
  current?: boolean;
  className?: string;
}) {
  const p = Math.round(Math.max(0, Math.min(100, percent)));
  const t = useTranslations("ui");
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col rounded-card bg-surface p-4 shadow-card ring-1 ring-inset transition-[transform,box-shadow] duration-150 hover:shadow-raised active:scale-[0.98] max:border-[3px] max:border-fg max:ring-0 max:active:scale-100 max:active:translate-x-1 max:active:translate-y-1 max:active:shadow-none",
        current ? "ring-2 ring-brand-500 max:bg-brand-50" : "ring-line/70",
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <span
          className={cn(
            "inline-grid size-11 place-items-center rounded-full text-h2 font-bold text-white max:rounded-none max:border-[3px] max:border-fg max:bg-brand-300 max:font-max-display max:text-fg",
            DOT[(index - 1) % DOT.length],
          )}
        >
          {index}
        </span>
        {locked ? <Icon name="lock" size={20} className="text-fg-subtle" label={t("locked")} /> : current ? <Icon name="star" size={20} filled className="text-warning" label={t("currentLevel")} /> : null}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        {code && <span className="text-small font-bold text-fg-muted">{code}</span>}
        <span className="text-h3 text-fg">{title}</span>
      </div>
      <div className="mt-1 flex items-center justify-between text-caption text-fg-muted">
        <span>{t("topics", { n: topics })}</span>
        <span>{p}%</span>
      </div>
      <ProgressBar value={p} label={`${title}: ${p}%`} size="sm" className="mt-2" />
    </Link>
  );
}
