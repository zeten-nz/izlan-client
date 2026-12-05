import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { UI_V2 } from "@/config/flags";
import { cn } from "@/lib/cn";
import { Sticker } from "@/components/ui/Sticker";

type Props = {
  sticker: string;
  title: ReactNode;
  lead?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

/** Barcha auth formalarining umumiy ko'rinishi: sticker, katta sarlavha, forma, pastki havola. */
export function AuthFrame({ sticker, title, lead, children, footer }: Props) {
  if (UI_V2) {
    // Qism 7.5: oq karta, sarlavha bir qatorda (eski kursiv bezak oddiy matnga aylanadi), bitta asosiy tugma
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
  return (
    <div className="w-full max-w-[520px]">
      <Sticker tone="acid" rotate={-2}>
        {sticker}
      </Sticker>
      <h1 className="display-cond mt-5 text-[clamp(40px,7vw,64px)]">{title}</h1>
      {lead && <p className="mt-4 max-w-md text-lg leading-snug text-ink/80">{lead}</p>}
      <div className="mt-8">{children}</div>
      {footer && <div className="mt-8 border-t-[3px] border-ink pt-6 text-[17px]">{footer}</div>}
    </div>
  );
}

export function TextLink({ children, className, ...props }: ComponentProps<typeof Link>) {
  if (UI_V2) {
    return (
      <Link {...props} className={cn("tap relative font-semibold text-accent hover:underline", typeof className === "string" && className)}>
        {children}
      </Link>
    );
  }
  return (
    <Link
      {...props}
      className={cn("font-bold underline decoration-[3px] underline-offset-4 hover:bg-acid focus-visible:bg-acid", typeof className === "string" && className)}
    >
      {children}
    </Link>
  );
}
