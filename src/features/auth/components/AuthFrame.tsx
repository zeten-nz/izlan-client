import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = {
  sticker: string;
  title: ReactNode;
  lead?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

/** Barcha auth formalarining umumiy ko'rinishi (Qism 7.5): oq karta, sarlavha bir qatorda, bitta asosiy tugma. */
export function AuthFrame({ sticker, title, lead, children, footer }: Props) {
  return (
    <div className="w-full max-w-[440px] rounded-card bg-surface p-6 shadow-card ring-1 ring-inset ring-line/70 sm:p-8">
      <p className="text-small font-semibold text-brand-700">{sticker}</p>
      <h1 className="mt-1 text-h1 [&_.serif-i]:font-[inherit] [&_.serif-i]:not-italic">{title}</h1>
      {lead && <p className="mt-2 text-body text-fg-muted">{lead}</p>}
      <div className="mt-6">{children}</div>
      {footer && <div className="mt-6 border-t border-line pt-5 text-small text-fg-muted">{footer}</div>}
    </div>
  );
}

export function TextLink({ children, className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={cn("tap relative font-semibold text-accent hover:underline", typeof className === "string" && className)}>
      {children}
    </Link>
  );
}
