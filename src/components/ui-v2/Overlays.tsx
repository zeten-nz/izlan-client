"use client";

import { Dialog as RDialog, Tabs as RTabs } from "radix-ui";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Toaster as SonnerToaster } from "sonner";
import { Drawer } from "vaul";
import { cn } from "@/lib/cn";
import { IconButton } from "./Button";

/* Qatlamli komponentlar: Sheet (pastdan varaq, vaul), Dialog (radix), Tabs (radix), Toaster (sonner). */

/**
 * Pastdan chiqadigan varaq (mobil "Yana" menyusi, tasdiqlash): barmoq bilan pastga tortib yopiladi, fokus ichida
 * ushlanadi, Esc va fon bosilganda yopiladi. `title` ekran o'quvchiga ham beriladi.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  hideTitle,
  trigger,
  children,
  className,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: string;
  /** Sarlavha ko'rinmasin (faqat ekran o'quvchiga) */
  hideTitle?: boolean;
  trigger?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Drawer.Trigger asChild>{trigger}</Drawer.Trigger>}
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[70] bg-black/40" />
        <Drawer.Content
          className={cn(
            "v2-root fixed inset-x-0 bottom-0 z-[71] mx-auto flex max-h-[88dvh] max-w-[560px] flex-col rounded-t-sheet bg-surface font-v2 text-fg outline-none max:border-[3px] max:border-b-0 max:border-fg",
            "pb-[max(16px,env(safe-area-inset-bottom))]",
            className,
          )}
        >
          <div className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-line-strong max:h-2 max:w-14 max:rounded-none" aria-hidden />
          <Drawer.Title className={cn("px-5 pt-4 text-h1", hideTitle && "sr-only")}>{title}</Drawer.Title>
          {description ? (
            <Drawer.Description className="px-5 pt-1 text-small text-fg-muted">{description}</Drawer.Description>
          ) : (
            <Drawer.Description className="sr-only">{title}</Drawer.Description>
          )}
          <div className="mt-3 overflow-y-auto px-3">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

/** Markaziy modal oyna (desktop) — mobilda ham ishlaydi, lekin mobilda iloji boricha Sheet afzal. */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  trigger,
  children,
  footer,
  className,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: string;
  trigger?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const t = useTranslations("common");
  return (
    <RDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RDialog.Trigger asChild>{trigger}</RDialog.Trigger>}
      <RDialog.Portal>
        <RDialog.Overlay className="fixed inset-0 z-[70] bg-black/40" />
        <RDialog.Content
          className={cn(
            "v2-root fixed left-1/2 top-1/2 z-[71] w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-sheet bg-surface p-6 font-v2 text-fg shadow-raised outline-none max:border-[3px] max:border-fg",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <RDialog.Title className="text-h1">{title}</RDialog.Title>
            <RDialog.Close asChild>
              <IconButton icon="close" label={t("close")} className="-mr-2 -mt-2" />
            </RDialog.Close>
          </div>
          {description ? (
            <RDialog.Description className="mt-2 text-body text-fg-muted">{description}</RDialog.Description>
          ) : (
            <RDialog.Description className="sr-only">{title}</RDialog.Description>
          )}
          {children && <div className="mt-4">{children}</div>}
          {footer && <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>}
        </RDialog.Content>
      </RDialog.Portal>
    </RDialog.Root>
  );
}

/**
 * Segmentli tablar (Daftar: Lug'at / Eslatmalar / …). Klaviatura: chap/o'ng o'qlar (radix).
 * `items` — [qiymat, nom, kontent].
 */
export function Tabs({
  items,
  defaultValue,
  value,
  onValueChange,
  label,
  className,
  listClassName,
}: {
  items: Array<{ value: string; label: ReactNode; content: ReactNode }>;
  defaultValue?: string;
  value?: string;
  onValueChange?: (v: string) => void;
  label: string;
  className?: string;
  /** Ro'yxat joylashuvi (masalan mobilda 2×2 to'r: "grid grid-cols-2 sm:flex") */
  listClassName?: string;
}) {
  return (
    <RTabs.Root defaultValue={defaultValue ?? items[0]?.value} value={value} onValueChange={onValueChange} className={className}>
      <RTabs.List
        aria-label={label}
        className={cn("no-scrollbar flex gap-1 overflow-x-auto rounded-[14px] bg-surface-2 p-1 max:rounded-none max:border-2 max:border-fg max:bg-surface", listClassName)}
      >
        {items.map((it) => (
          <RTabs.Trigger
            key={it.value}
            value={it.value}
            className="h-11 flex-1 shrink-0 whitespace-nowrap rounded-[10px] px-3 text-small font-semibold text-fg-muted transition-colors data-[state=active]:bg-surface data-[state=active]:text-fg data-[state=active]:shadow-card max:rounded-none max:text-fg max:data-[state=active]:bg-fg max:data-[state=active]:text-fg-inverse max:data-[state=active]:shadow-none"
          >
            {it.label}
          </RTabs.Trigger>
        ))}
      </RTabs.List>
      {items.map((it) => (
        <RTabs.Content key={it.value} value={it.value} className="mt-4 outline-none">
          {it.content}
        </RTabs.Content>
      ))}
    </RTabs.Root>
  );
}

/** Ilova bo'ylab bitta marta qo'yiladi (Qism 2 qobig'ida). Chaqirish: `import { toast } from "sonner"`. */
export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      offset={16}
      toastOptions={{
        classNames: {
          toast: "!font-v2 !rounded-[16px] !shadow-raised !border-line max:!rounded-none max:!border-[3px] max:!border-fg",
          title: "!text-small !font-semibold",
        },
      }}
    />
  );
}
