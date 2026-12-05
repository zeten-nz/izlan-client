import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import { Avatar } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/cn";
import { withMe, type LeaderboardView } from "./types";

const MEDAL = ["bg-warning text-white", "bg-[#C0C7D2] text-fg", "bg-[#D9A37A] text-white"];

/**
 * Haftalik Top-3 + o'z o'rni (Musobaqa va Asosiy sahifalarida). Reyting bo'sh bo'lsa — chaqiruv matni.
 * `title` berilsa sarlavha bilan, aks holda faqat ro'yxat.
 */
export function TopStudents({ board, title = "Hafta yetakchilari", className }: { board: LeaderboardView; title?: string; className?: string }) {
  const top = withMe(board).slice(0, 3);
  return (
    <section className={cn("rounded-card bg-tint-mint p-5 sm:p-6", className)} aria-labelledby="top-h" data-testid="top-students">
      <div className="flex items-center justify-between gap-3">
        <h2 id="top-h" className="text-h2 text-ink-mint">
          {title}
        </h2>
        <Link href={`${ROUTES.student}/compete/reyting`} className="inline-flex items-center gap-0.5 text-small font-semibold text-ink-mint">
          Barchasi
          <Icon name="chevron-right" size={18} />
        </Link>
      </div>
      {top.length === 0 ? (
        <p className="mt-2 text-small text-fg">Shu hafta hali hech kim XP to‘plamadi — birinchi bo‘ling!</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {top.map((e, i) => (
            <li key={`${e.rank}-${e.name}`} className={cn("flex items-center gap-3 rounded-[14px] bg-white/70 px-3 py-2", e.isMe && "ring-2 ring-inset ring-ink-mint")}>
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-caption font-bold", MEDAL[i])}>{e.rank}</span>
              <Avatar name={e.initials.split("").join(" ")} size={32} />
              <span className="min-w-0 flex-1 truncate text-small font-semibold">{e.isMe ? `${e.name} (siz)` : e.name}</span>
              <span className="text-small font-semibold tabular-nums">{e.xp} XP</span>
            </li>
          ))}
        </ol>
      )}
      {top.length > 0 && (
        <p className="mt-3 text-small text-fg">
          {board.me.rank ? (
            <>
              Siz: <b>{board.me.rank}-o‘rin</b> · {board.me.xp} XP
            </>
          ) : (
            "Bitta dars tugating — reytingga kirasiz."
          )}
        </p>
      )}
    </section>
  );
}
