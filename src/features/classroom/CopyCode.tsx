"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

/** Sinf kodi + nusxalash (44px). Bosh sahifa va ro'yxatlarda. */
export function CopyCode({ code, className }: { code: string; className?: string }) {
  const t = useTranslations("staff.teacher.copy");
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label={t("aria", { code })}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          toast.error(t("fail"));
        }
      }}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-[12px] bg-surface-2 px-3 font-mono text-small font-bold tracking-widest hover:bg-line max:rounded-none max:border-2 max:border-fg max:bg-surface max:hover:bg-brand-100",
        className,
      )}
    >
      {code}
      <Icon name={done ? "check" : "copy"} size={16} className={done ? "text-success" : "text-fg-muted max:text-fg"} />
    </button>
  );
}
