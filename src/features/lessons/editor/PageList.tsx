"use client";

import { Reorder, useDragControls } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button, Dialog } from "@/components/ui-v2";
import { cn } from "@/lib/cn";
import { PAGE_TEMPLATES } from "./templates";
import { STAGE_H, STAGE_W, type Block, type Page } from "../types";

const TINT: Record<Block["type"], string> = {
  heading: "bg-fg",
  text: "bg-fg/35",
  callout: "bg-brand-300",
  image: "bg-sky",
  audio: "bg-bubble",
  choice: "bg-cobalt/70",
  fillblank: "bg-tomato/70",
  grammarRef: "bg-bubble",
};

/** Kichik oldindan ko'rinish: bloklar rangli to'rtburchak sifatida (tez va yengil). */
function Thumb({ page }: { page: Page }) {
  return (
    <div className="relative w-full overflow-hidden rounded-[8px] bg-white ring-1 ring-inset ring-line max:rounded-none max:ring-2 max:ring-fg" style={{ aspectRatio: "16 / 9" }}>
      {[...page.blocks]
        .sort((a, b) => a.z - b.z)
        .map((b) => (
          <div
            key={b.id}
            className={cn("absolute rounded-[2px]", TINT[b.type])}
            style={{ left: `${(b.x / STAGE_W) * 100}%`, top: `${(b.y / STAGE_H) * 100}%`, width: `${(b.w / STAGE_W) * 100}%`, height: `${(b.h / STAGE_H) * 100}%`, opacity: 0.85 }}
          />
        ))}
    </div>
  );
}

type Props = {
  pages: Page[];
  currentId: string;
  horizontal: boolean;
  onSelect: (id: string) => void;
  onAdd: () => void;
  /** Shablondan sahifa (joriy sahifadan keyin) */
  onAddTemplate: (templateId: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onReorder: (pages: Page[]) => void;
};

const addBtn =
  "flex min-h-11 items-center justify-center gap-1.5 rounded-[12px] text-small font-semibold transition-colors max:rounded-none max:border-2 max:border-fg";

export function PageList({ pages, currentId, horizontal, onSelect, onAdd, onAddTemplate, onDuplicate, onDelete, onReorder }: Props) {
  const t = useTranslations("staff.editor");
  const [picker, setPicker] = useState(false);
  return (
    <div className={cn(horizontal ? "flex items-stretch gap-3 overflow-x-auto pb-2" : "space-y-2")}>
      <Reorder.Group axis={horizontal ? "x" : "y"} values={pages} onReorder={onReorder} className={cn(horizontal ? "flex gap-3" : "space-y-2")} as="ol">
        {pages.map((p, i) => (
          <PageItem
            key={p.id}
            page={p}
            index={i}
            active={p.id === currentId}
            horizontal={horizontal}
            canDelete={pages.length > 1}
            onSelect={() => onSelect(p.id)}
            onDuplicate={() => onDuplicate(p.id)}
            onDelete={() => onDelete(p.id)}
          />
        ))}
      </Reorder.Group>
      <div className={cn("grid gap-2", horizontal ? "w-36 shrink-0" : "grid-cols-2 pt-1")}>
        <button type="button" onClick={onAdd} className={cn(addBtn, "border border-dashed border-line-strong text-fg hover:bg-surface-2 max:border-dashed")}>
          <Icon name="plus" size={18} />
          {t("pages.addPage")}
        </button>
        <button type="button" onClick={() => setPicker(true)} data-testid="page-template-open" className={cn(addBtn, "bg-brand-50 text-brand-800 hover:bg-brand-100 max:bg-brand-300 max:text-fg")}>
          <Icon name="template" size={18} />
          {t("pages.template")}
        </button>
      </div>
      <Dialog
        open={picker}
        onOpenChange={setPicker}
        title={t("pages.tplTitle")}
        description={t("pages.tplDesc")}
        className="max-w-xl"
      >
        <ul className="grid max-h-[60vh] gap-2 overflow-y-auto sm:grid-cols-2">
          {PAGE_TEMPLATES.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                onClick={() => {
                  onAddTemplate(x.id);
                  setPicker(false);
                }}
                className="block h-full w-full rounded-[14px] bg-surface p-3 text-left ring-1 ring-inset ring-line transition-colors hover:bg-brand-50 hover:ring-brand-300 max:rounded-none max:border-2 max:border-fg max:ring-0 max:hover:bg-brand-100"
              >
                <span className="block text-body font-semibold">{t(`pageTpl.${x.id}.label`)}</span>
                <span className="mt-0.5 block text-small text-fg-muted">{t(`pageTpl.${x.id}.hint`)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-end">
          <Button variant="secondary" onClick={() => setPicker(false)}>
            {t("pages.cancel")}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

const miniBtn =
  "-my-1.5 inline-grid size-11 place-items-center rounded-[10px] text-fg-muted transition-colors hover:bg-surface hover:text-fg disabled:pointer-events-none disabled:opacity-30 max:rounded-none max:text-fg";

function PageItem({
  page,
  index,
  active,
  horizontal,
  canDelete,
  onSelect,
  onDuplicate,
  onDelete,
}: {
  page: Page;
  index: number;
  active: boolean;
  horizontal: boolean;
  canDelete: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("staff.editor.pages");
  const controls = useDragControls();
  return (
    <Reorder.Item value={page} dragListener={false} dragControls={controls} className={cn("list-none", horizontal && "w-40 shrink-0")}>
      <div
        className={cn(
          "rounded-[14px] p-1.5 transition-colors max:rounded-none max:border-2",
          active ? "bg-brand-50 ring-2 ring-inset ring-brand-500 max:border-fg max:bg-brand-300 max:shadow-[4px_4px_0_0_var(--color-fg)] max:ring-0" : "bg-surface-2 hover:bg-line/60 max:border-fg max:bg-surface",
        )}
      >
        <button type="button" onClick={onSelect} className="block w-full text-left" aria-current={active || undefined} aria-label={t("pageN", { n: index + 1 })}>
          <Thumb page={page} />
        </button>
        <div className="mt-1 flex items-center justify-between gap-1">
          <span
            className="inline-flex h-8 cursor-grab touch-none select-none items-center gap-0.5 rounded-[8px] pr-1.5 text-small font-semibold tabular-nums text-fg hover:bg-surface active:cursor-grabbing max:rounded-none"
            onPointerDown={(e) => controls.start(e)}
            title={t("drag")}
          >
            <Icon name="grip" size={16} className="text-fg-muted" />
            {index + 1}
            {page.gate !== "free" ? <Icon name="lock" size={14} className="ml-1 text-fg-muted" label={t("gated")} /> : null}
          </span>
          <span className="flex">
            <button type="button" className={miniBtn} onClick={onDuplicate} title={t("dupTitle")} aria-label={t("dupAria")}>
              <Icon name="copy" size={16} />
            </button>
            <button type="button" className={cn(miniBtn, "hover:text-danger-700")} disabled={!canDelete} onClick={onDelete} title={t("del")} aria-label={t("del")}>
              <Icon name="trash" size={16} />
            </button>
          </span>
        </div>
      </div>
    </Reorder.Item>
  );
}
