import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

type Common = {
  icon?: IconName;
  label: ReactNode;
  hint?: ReactNode;
  /** O'ng tomonda: son, badge yoki switch. Berilmasa — ">" o'q (havola bo'lsa). */
  trailing?: ReactNode;
  tone?: "default" | "danger";
  /** Joriy sahifa (navigatsiyada): ajratib ko'rsatiladi, aria-current="page" */
  current?: boolean;
  className?: string;
};

const base =
  "flex min-h-14 w-full items-center gap-3.5 rounded-[14px] px-3 py-2.5 text-left transition-colors hover:bg-surface-2 active:bg-line/60 max:rounded-none max:active:bg-brand-100";

function Inner({ icon, label, hint, trailing, tone, chevron }: Common & { chevron: boolean }) {
  return (
    <>
      {icon && (
        <span className={cn("inline-grid size-9 shrink-0 place-items-center rounded-[10px] max:rounded-none max:border-2 max:border-fg", tone === "danger" ? "bg-tint-rose text-ink-rose" : "bg-surface-2 text-fg max:bg-surface")}>
          <Icon name={icon} size={20} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className={cn("block text-body font-medium", tone === "danger" ? "text-danger-700" : "text-fg")}>{label}</span>
        {hint && <span className="block truncate text-small text-fg-muted">{hint}</span>}
      </span>
      {trailing ?? (chevron && <Icon name="chevron-right" size={18} className="text-fg-subtle" />)}
    </>
  );
}

/** "Yana" varag'i va sozlamalar ro'yxati qatori: ikonka + nom (+ izoh) + o'ng tomonda o'q/son. */
export function ListItem(props: Common & ({ href: string; onClick?: never } | { href?: never; onClick: () => void })) {
  const { href, onClick, className, current, ...rest } = props;
  if (href) {
    return (
      <Link href={href} aria-current={current ? "page" : undefined} className={cn(base, current && "bg-brand-50 hover:bg-brand-50 max:bg-brand-300 max:shadow-[inset_6px_0_0_var(--color-fg)] max:hover:bg-brand-300", className)}>
        <Inner {...rest} chevron />
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cn(base, className)}>
      <Inner {...rest} chevron={false} />
    </button>
  );
}

export function ListGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-0.5", className)}>{children}</div>;
}
