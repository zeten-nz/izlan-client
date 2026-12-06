"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type SyntheticEvent } from "react";
import { Icon } from "@/components/icons/Icon";
import { Badge, Button, Dialog, EmptyState } from "@/components/ui-v2";
import { Field, FormAlert } from "@/features/auth/components/fields";
import { PageHeader, StaffPage } from "@/features/staff/ui";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { TeacherClassRow } from "./types";

/** Ustoz: Sinflarim (U3.3) — sinf kartalari; "Sinf yaratish" — asosiy amal (oyna). */
export function TeacherClasses({ classes }: { classes: TeacherClassRow[] }) {
  const t = useTranslations("staff.classes");
  const searchParams = useSearchParams();
  // Bosh sahifadan "Sinf yaratish" (?new=1) — oyna darhol ochiladi
  const [open, setOpen] = useState(() => searchParams.get("new") === "1");
  const active = classes.filter((c) => !c.archived);
  const archived = classes.filter((c) => c.archived);

  return (
    <StaffPage>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Button iconLeft="plus" onClick={() => setOpen(true)} data-testid="new-class">
            {t("create")}
          </Button>
        }
      />
      <CreateClassDialog open={open} onOpenChange={setOpen} />

      {classes.length === 0 ? (
        <EmptyState
          icon="classes"
          title={t("emptyTitle")}
          text={t("emptyText")}
          action={
            <Button iconLeft="plus" onClick={() => setOpen(true)}>
              {t("create")}
            </Button>
          }
        />
      ) : (
        <>
          {active.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {active.map((c) => (
                <ClassCard key={c.id} c={c} />
              ))}
            </ul>
          ) : (
            <p className="text-body text-fg-muted">{t("allArchived")}</p>
          )}
          {archived.length ? (
            <details className="group mt-8">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-[12px] px-2 text-small font-semibold text-fg-muted hover:bg-surface-2 hover:text-fg max:rounded-none [&::-webkit-details-marker]:hidden">
                <Icon name="chevron-right" size={18} className="transition-transform group-open:rotate-90" />
                {t("archive", { n: archived.length })}
              </summary>
              <ul className="mt-3 grid gap-3 md:grid-cols-2">
                {archived.map((c) => (
                  <ClassCard key={c.id} c={c} />
                ))}
              </ul>
            </details>
          ) : null}
        </>
      )}
    </StaffPage>
  );
}

function ClassCard({ c }: { c: TeacherClassRow }) {
  const t = useTranslations("staff.classes");
  return (
    <li>
      <Link
        href={`/teacher/classes/${c.id}`}
        className={cn(
          "block rounded-card p-4 shadow-card ring-1 ring-inset ring-line/70 transition-[transform,box-shadow] hover:shadow-raised sm:p-5 max:border-[3px] max:border-fg max:ring-0 max:hover:-translate-x-0.5 max:hover:-translate-y-0.5",
          c.archived ? "bg-surface-2" : "bg-surface",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="break-words text-h2">{c.name}</h2>
            {c.room ? <p className="mt-0.5 text-small text-fg-muted">{c.room}</p> : null}
          </div>
          <span className="shrink-0 rounded-[10px] bg-surface-2 px-2.5 py-1 font-mono text-small font-bold tracking-widest max:rounded-none max:border-2 max:border-fg max:bg-surface" aria-label={t("codeAria", { code: c.joinCode })}>
            {c.joinCode}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-small text-fg-muted">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="classes" size={16} />
            {t("students", { n: c.members })}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name="lesson" size={16} />
            {t("lessons", { n: c.lessons })}
          </span>
          {c.openQuestions ? (
            <Badge tone="danger" icon="questions">
              {t("unanswered", { n: c.openQuestions })}
            </Badge>
          ) : null}
          {c.archived ? <Badge>{t("archived")}</Badge> : null}
        </div>
      </Link>
    </li>
  );
}

function CreateClassDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useTranslations("staff.classes");
  const tc = useTranslations("staff.common");
  const router = useRouter();
  const [name, setName] = useState("");
  const [room, setRoom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await apiPost<{ id: string }>("/staff/classes", { name, room });
    if (r.ok) router.push(`/teacher/classes/${r.data.id}`);
    else {
      setBusy(false);
      setError(r.fieldErrors.name ?? r.fieldErrors.room ?? r.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={t("newTitle")} description={t("newDesc")}>
      <form onSubmit={create} className="space-y-4">
        <Field label={t("name")} value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} placeholder={t("namePh")} />
        <Field label={t("roomOpt")} value={room} maxLength={60} onChange={(e) => setRoom(e.target.value)} placeholder={t("roomPh")} />
        <FormAlert>{error}</FormAlert>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {tc("cancel")}
          </Button>
          <Button type="submit" loading={busy} disabled={!name.trim()} iconRight="arrow-right">
            {t("createBtn")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
