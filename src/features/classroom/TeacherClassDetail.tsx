"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { Avatar, Badge, Button, Dialog, EmptyState, ProgressBar, Tabs } from "@/components/ui-v2";
import { Field } from "@/features/auth/components/fields";
import { ActionMenu, PageHeader, Panel, SearchInput, SelectField, StaffPage, useConfirm } from "@/features/staff/ui";
import { apiPost, apiSend } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { TeacherClassDetail } from "./types";

type MyLesson = { id: string; title: string; published: unknown; topic: { title: string; levelCode: string } };
type Res = { ok: boolean; message?: string };

const iconBtn =
  "inline-grid size-11 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg disabled:opacity-35 max:rounded-none max:border-2 max:border-fg max:text-fg";

/** Ustoz: bitta sinf (U3.3) — kod kartasi tepada; yorliqlar: Darslar · O'quvchilar · Sozlamalar. */
export function TeacherClassDetailView({ data, myLessons }: { data: TeacherClassDetail; myLessons: MyLesson[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [ask, confirmDialog] = useConfirm();
  const publishedCount = data.lessons.filter((l) => l.published).length;

  const run = async (key: string, f: () => Promise<Res>, done?: string) => {
    setBusy(key);
    const r = await f();
    setBusy(null);
    if (!r.ok) toast.error(r.message ?? "Xatolik");
    else {
      if (done) toast.success(done);
      router.refresh();
    }
    return r.ok;
  };

  return (
    <StaffPage>
      {confirmDialog}
      <PageHeader
        back={{ href: "/teacher/classes", label: "Sinflarim" }}
        title={data.name}
        meta={
          <>
            {data.room ? <Badge icon="home">{data.room}</Badge> : null}
            <Badge icon="classes">{data.members.length} o&apos;quvchi</Badge>
            {data.archived ? <Badge tone="warning">Arxivda</Badge> : null}
          </>
        }
        actions={
          <Button asChild variant={data.openQuestions ? "primary" : "secondary"}>
            <Link href={`/teacher/questions?classId=${data.id}`}>
              <Icon name="questions" size={20} />
              Savollar{data.openQuestions ? ` · ${data.openQuestions}` : ""}
            </Link>
          </Button>
        }
      />

      {data.archived ? (
        <p className="mb-5 rounded-[14px] bg-tint-sun px-4 py-3 text-small font-medium text-ink-sun max:rounded-none max:border-2 max:border-fg">
          Sinf arxivlangan: yangi o&apos;quvchi qo&apos;shilmaydi va savol yuborilmaydi.
        </p>
      ) : null}

      <CodeCard data={data} busy={busy} onNewCode={async () => {
        if (await ask({ title: "Yangi kod yaratilsinmi?", text: "Eski kod bilan endi qo'shilib bo'lmaydi. Sinfdagi o'quvchilar qoladi.", confirm: "Yangi kod" }))
          void run("code", () => apiPost(`/staff/classes/${data.id}/code`, {}), "Yangi kod yaratildi");
      }} />

      <Tabs
        className="mt-6"
        label="Sinf bo'limlari"
        items={[
          {
            value: "lessons",
            label: `Darslar (${data.lessons.length})`,
            content: <LessonsTab data={data} myLessons={myLessons} busy={busy} run={run} ask={ask} />,
          },
          {
            value: "members",
            label: `O'quvchilar (${data.members.length})`,
            content:
              data.members.length === 0 ? (
                <EmptyState icon="classes" title="Hali hech kim qo'shilmagan" text="Yuqoridagi kodni o'quvchilarga bering." />
              ) : (
                <ul className="divide-y divide-line overflow-hidden rounded-card bg-surface shadow-card ring-1 ring-inset ring-line/70 max:divide-y-2 max:divide-fg max:border-[3px] max:border-fg max:ring-0">
                  {data.members.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 p-3 sm:px-4">
                      <Avatar name={m.name} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-body font-semibold">{m.name}</p>
                        <p className="break-all text-small text-fg-muted">@{m.username}</p>
                      </div>
                      <div className="hidden w-40 shrink-0 sm:block">
                        <p className="mb-1 text-right text-caption tabular-nums text-fg-muted">
                          {m.completedLessons} / {publishedCount} dars
                        </p>
                        <ProgressBar size="sm" value={publishedCount ? (m.completedLessons / publishedCount) * 100 : 0} label={`${m.name}: ${m.completedLessons} / ${publishedCount} dars tugatgan`} />
                      </div>
                      <span className="text-small tabular-nums text-fg-muted sm:hidden">
                        {m.completedLessons}/{publishedCount}
                      </span>
                      <ActionMenu
                        label={`${m.name} — amallar`}
                        items={[
                          {
                            label: "Sinfdan chiqarish",
                            icon: "logout",
                            danger: true,
                            disabled: !!busy,
                            onSelect: async () => {
                              if (await ask({ title: "Sinfdan chiqarilsinmi?", text: `${m.name} bu sinf darslari va savollariga kira olmay qoladi.`, confirm: "Chiqarish", danger: true }))
                                void run("member", () => apiSend("DELETE", `/staff/classes/${data.id}/members/${m.id}`), "O'quvchi chiqarildi");
                            },
                          },
                        ]}
                      />
                    </li>
                  ))}
                </ul>
              ),
          },
          { value: "settings", label: "Sozlamalar", content: <SettingsTab data={data} busy={busy} run={run} /> },
        ]}
      />
    </StaffPage>
  );
}

function CodeCard({ data, busy, onNewCode }: { data: TeacherClassDetail; busy: string | null; onNewCode: () => void }) {
  const [copied, setCopied] = useState(false);
  const [board, setBoard] = useState(false);
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(data.joinCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Nusxalab bo'lmadi — kodni qo'lda yozing");
    }
  };
  return (
    <Panel tone="brand" aria-label="Qo'shilish kodi">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-small font-semibold text-fg-muted max:text-fg">O&apos;quvchilar uchun kod</p>
          <p className="mt-1 break-all font-mono text-[clamp(34px,8vw,52px)] font-black leading-none tracking-[0.15em]" data-testid="join-code">
            {data.joinCode}
          </p>
          <p className="mt-2 text-small">
            O&apos;quvchi: <b>Izlan → Yana → Sinflarim</b> → kodni yozadi.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="secondary" className="flex-1 md:flex-none" onClick={copyCode}>
            <Icon name={copied ? "check" : "copy"} size={20} />
            {copied ? "Nusxalandi" : "Nusxalash"}
          </Button>
          <Button variant="secondary" className="flex-1 md:flex-none" onClick={() => setBoard(true)}>
            <Icon name="present" size={20} />
            Doskaga
          </Button>
          <ActionMenu label="Kod — boshqa amallar" items={[{ label: "Yangi kod yaratish", icon: "refresh", onSelect: onNewCode, disabled: busy === "code" }]} />
        </div>
      </div>
      <Dialog open={board} onOpenChange={setBoard} title={data.name} className="max-w-[min(1100px,calc(100%-32px))] text-center">
        <p className="text-h2 text-fg-muted">Izlan → Yana → Sinflarim → kod:</p>
        <p className="my-6 break-all font-mono text-[clamp(56px,14vw,180px)] font-black leading-none tracking-[0.15em]">{data.joinCode}</p>
      </Dialog>
    </Panel>
  );
}

function LessonsTab({
  data,
  myLessons,
  busy,
  run,
  ask,
}: {
  data: TeacherClassDetail;
  myLessons: MyLesson[];
  busy: string | null;
  run: (key: string, f: () => Promise<Res>, done?: string) => Promise<boolean>;
  ask: ReturnType<typeof useConfirm>[0];
}) {
  const [pick, setPick] = useState("");
  const [q, setQ] = useState("");
  const assigned = useMemo(() => new Set(data.lessons.map((l) => l.id)), [data.lessons]);
  const candidates = useMemo(() => {
    const s = q.trim().toLocaleLowerCase("uz");
    return myLessons.filter((l) => !assigned.has(l.id) && (!s || l.title.toLocaleLowerCase("uz").includes(s) || l.topic.title.toLocaleLowerCase("uz").includes(s)));
  }, [myLessons, assigned, q]);
  const n = data.members.length;

  return (
    <div className="space-y-4">
      <Panel title="Dars biriktirish">
        {myLessons.length === 0 ? (
          <p className="text-small">
            Hali darsingiz yo&apos;q.{" "}
            <Link href="/teacher/lessons" className="font-semibold text-accent underline">
              Dars yarating
            </Link>{" "}
            yoki{" "}
            <Link href="/teacher/library" className="font-semibold text-accent underline">
              kutubxonadan nusxa oling
            </Link>
            .
          </p>
        ) : (
          <div className="grid gap-2 md:grid-cols-[1fr_1.6fr_auto]">
            <SearchInput label="Darslarim ichidan qidirish" placeholder="Qidirish…" value={q} onChange={(e) => setQ(e.target.value)} />
            <SelectField compact hideLabel label="Biriktiriladigan dars" value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">Dars tanlang ({candidates.length})</option>
              {candidates.slice(0, 300).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} · {l.topic.levelCode} {l.published ? "" : "(qoralama)"}
                </option>
              ))}
            </SelectField>
            <Button
              size="sm"
              className="h-11 px-5"
              iconLeft="plus"
              disabled={!pick}
              loading={busy === "add"}
              onClick={async () => {
                if (await run("add", () => apiPost(`/staff/classes/${data.id}/lessons`, { lessonId: pick }), "Dars biriktirildi")) setPick("");
              }}
            >
              Biriktirish
            </Button>
          </div>
        )}
        <p className="mt-2 text-caption text-fg-muted">Qoralama dars o&apos;quvchilarga nashr qilingandan keyin ko&apos;rinadi.</p>
      </Panel>

      {data.lessons.length === 0 ? (
        <EmptyState icon="lesson" title="Sinfga hali dars biriktirilmagan" text="Yuqorida darsingizni tanlab biriktiring." />
      ) : (
        <ol className="space-y-2.5">
          {data.lessons.map((l, i) => (
            <li
              key={l.id}
              className="flex flex-wrap items-center gap-3 rounded-card bg-surface p-3 shadow-card ring-1 ring-inset ring-line/70 sm:flex-nowrap sm:px-4 max:border-[3px] max:border-fg max:ring-0"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-small font-bold tabular-nums max:rounded-none max:border-2 max:border-fg max:bg-surface">{i + 1}</span>
              <div className="min-w-0 flex-1 basis-48">
                <h3 className="break-words text-body font-semibold">
                  <Link href={`/teacher/lessons/${l.id}`} className="hover:underline">
                    {l.title}
                  </Link>
                </h3>
                <p className="text-small text-fg-muted">
                  {l.levelCode} · {l.topicTitle}
                </p>
                {l.published ? (
                  <div className="mt-1.5 flex items-center gap-2">
                    <ProgressBar size="sm" className="max-w-48" value={n ? (l.completedBy / n) * 100 : 0} label={`${l.completedBy} / ${n} o'quvchi tugatgan`} tone="success" />
                    <span className="shrink-0 text-caption tabular-nums text-fg-muted">
                      {l.completedBy} / {n} tugatgan
                    </span>
                  </div>
                ) : (
                  <Badge className="mt-1.5">Qoralama — o&apos;quvchilar ko&apos;rmaydi</Badge>
                )}
              </div>
              <div className="flex w-full items-center gap-1 sm:w-auto">
                <Button asChild variant="ghost" size="sm" className="mr-auto h-11 px-3 sm:mr-1">
                  <Link href={`/teacher/lessons/${l.id}/present${l.published ? "" : "?source=draft"}`}>
                    <Icon name="present" size={16} />
                    Sinfda ko&apos;rsatish
                  </Link>
                </Button>
                <button
                  type="button"
                  aria-label={`"${l.title}" — yuqoriga`}
                  className={iconBtn}
                  disabled={i === 0 || !!busy}
                  onClick={() => run("mv", () => apiPost(`/staff/classes/${data.id}/lessons/${l.id}/move/up`, {}))}
                >
                  <Icon name="arrow-up" size={18} />
                </button>
                <button
                  type="button"
                  aria-label={`"${l.title}" — pastga`}
                  className={iconBtn}
                  disabled={i === data.lessons.length - 1 || !!busy}
                  onClick={() => run("mv", () => apiPost(`/staff/classes/${data.id}/lessons/${l.id}/move/down`, {}))}
                >
                  <Icon name="arrow-down" size={18} />
                </button>
                <ActionMenu
                  label={`"${l.title}" — boshqa amallar`}
                  items={[
                    { label: "Tahrirlash", icon: "edit", href: `/teacher/lessons/${l.id}` },
                    "separator",
                    {
                      label: "Sinfdan olib tashlash",
                      icon: "trash",
                      danger: true,
                      disabled: !!busy,
                      onSelect: async () => {
                        if (await ask({ title: "Sinfdan olib tashlansinmi?", text: `"${l.title}" bu sinfdan olinadi. Dars o'zi o'chmaydi.`, confirm: "Olib tashlash", danger: true }))
                          void run("rm", () => apiSend("DELETE", `/staff/classes/${data.id}/lessons/${l.id}`), "Dars sinfdan olindi");
                      },
                    },
                  ]}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function SettingsTab({ data, busy, run }: { data: TeacherClassDetail; busy: string | null; run: (key: string, f: () => Promise<Res>, done?: string) => Promise<boolean> }) {
  const [name, setName] = useState(data.name);
  const [room, setRoom] = useState(data.room);
  const [helpLink, setHelpLink] = useState(data.helpLink);
  const dirty = name !== data.name || room !== data.room || helpLink !== data.helpLink;
  return (
    <div className="space-y-4">
      <Panel title="Sinf ma'lumotlari">
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run("settings", () => apiSend("PUT", `/staff/classes/${data.id}`, { name, room, helpLink }), "Saqlandi");
          }}
        >
          <Field label="Sinf nomi" value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} />
          <Field label="Xona" value={room} maxLength={60} placeholder="109-xona" onChange={(e) => setRoom(e.target.value)} />
          <Field
            className="sm:col-span-2"
            label="Onlayn guruh havolasi (ixtiyoriy)"
            value={helpLink}
            maxLength={300}
            inputMode="url"
            placeholder="https://t.me/…"
            onChange={(e) => setHelpLink(e.target.value)}
            hint="Faqat https havola. Discord 13 yoshdan kichiklarga ruxsat bermaydi — kichik sinflar uchun Telegram guruh yoki maktab chatini qo'ying."
          />
          <div className="sm:col-span-2">
            <Button type="submit" loading={busy === "settings"} disabled={!dirty || !name.trim()}>
              Saqlash
            </Button>
          </div>
        </form>
      </Panel>
      <Panel tone="danger" title={data.archived ? "Arxivdan chiqarish" : "Arxivlash"}>
        <p className={cn("text-small text-fg-muted")}>
          {data.archived
            ? "Sinf yana faol bo'ladi: kod bilan qo'shilish va savol yuborish ochiladi."
            : "Arxivlangan sinfga yangi o'quvchi qo'shilmaydi va savol yuborilmaydi. Ma'lumotlar saqlanadi, istalgan vaqt qaytarasiz."}
        </p>
        <Button
          variant={data.archived ? "secondary" : "danger"}
          className="mt-3"
          iconLeft="archive"
          loading={busy === "arch"}
          onClick={() =>
            run("arch", () => apiPost(`/staff/classes/${data.id}/${data.archived ? "unarchive" : "archive"}`, {}), data.archived ? "Sinf arxivdan chiqarildi" : "Sinf arxivlandi")
          }
        >
          {data.archived ? "Arxivdan chiqarish" : "Sinfni arxivlash"}
        </Button>
      </Panel>
    </div>
  );
}
