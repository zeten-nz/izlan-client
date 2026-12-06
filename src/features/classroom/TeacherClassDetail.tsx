"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { apiPost, apiSend } from "@/lib/api";
import { cn } from "@/lib/cn";
import { field, small, smallBase, smallDanger } from "./TeacherClasses";
import type { TeacherClassDetail } from "./types";

type MyLesson = { id: string; title: string; published: unknown; topic: { title: string; levelCode: string } };

/** Ustoz: bitta sinf — kod, sozlamalar, darslar, o'quvchilar. */
export function TeacherClassDetailView({ data, myLessons }: { data: TeacherClassDetail; myLessons: MyLesson[] }) {
  const router = useRouter();
  const [name, setName] = useState(data.name);
  const [room, setRoom] = useState(data.room);
  const [helpLink, setHelpLink] = useState(data.helpLink);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pick, setPick] = useState("");
  const [lessonQuery, setLessonQuery] = useState("");

  const assigned = useMemo(() => new Set(data.lessons.map((l) => l.id)), [data.lessons]);
  const candidates = useMemo(() => {
    const q = lessonQuery.trim().toLocaleLowerCase("uz");
    return myLessons.filter((l) => !assigned.has(l.id) && (!q || l.title.toLocaleLowerCase("uz").includes(q) || l.topic.title.toLocaleLowerCase("uz").includes(q)));
  }, [myLessons, assigned, lessonQuery]);

  const run = async (key: string, f: () => Promise<{ ok: boolean; message?: string }>) => {
    setBusy(key);
    setError(null);
    const r = await f();
    setBusy(null);
    if (!r.ok) setError(r.message ?? "Xatolik");
    else router.refresh();
    return r.ok;
  };

  const saveSettings = async () => {
    setSaved(false);
    setBusy("settings");
    setError(null);
    const r = await apiSend("PUT", `/staff/classes/${data.id}`, { name, room, helpLink });
    setBusy(null);
    if (!r.ok) setError(r.message);
    else {
      setSaved(true);
      router.refresh();
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(data.joinCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-8 sm:py-10">
      <Link href="/teacher/classes" className="font-bold underline decoration-[3px] underline-offset-4 hover:bg-acid">
        ← Sinflarim
      </Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <h1 className="display min-w-0 break-words text-[clamp(30px,5vw,60px)]">
          {data.name}
          <span className="text-tomato">.</span>
        </h1>
        <Link href={`/teacher/questions?classId=${data.id}`} className={data.openQuestions ? cn(smallBase, "bg-tomato hover:bg-acid") : small}>
          Savollar{data.openQuestions ? ` · ${data.openQuestions} javobsiz` : ""} →
        </Link>
      </div>
      {data.archived ? (
        <p className="mt-4 border-[3px] border-ink bg-paper-2 p-3 font-semibold">Sinf arxivlangan: yangi o&apos;quvchi qo&apos;shilmaydi va savol yuborilmaydi.</p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-4 border-[3px] border-ink bg-tomato p-3 font-semibold">
          {error}
        </p>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* Kod */}
        <section className="border-[3px] border-ink bg-acid p-4 shadow-[6px_6px_0_0_var(--color-ink)] sm:p-5" aria-label="Qo'shilish kodi">
          <p className="label">O&apos;quvchilar uchun kod</p>
          <p className="mt-2 break-all font-mono text-[clamp(36px,9vw,64px)] font-black leading-none tracking-[0.15em]" data-testid="join-code">
            {data.joinCode}
          </p>
          <p className="mt-3 text-sm leading-snug">
            O&apos;quvchi: <b>Izlan → O&apos;qish → Ustoz sinflari</b> → kodni yozadi. Kodni doskaga yozib qo&apos;yishingiz mumkin.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={small} onClick={copyCode}>
              {copied ? "Nusxalandi ✓" : "Nusxalash"}
            </button>
            <button
              type="button"
              className={small}
              disabled={busy === "code"}
              onClick={() => {
                if (window.confirm("Yangi kod yaratilsinmi? Eski kod bilan endi qo'shilib bo'lmaydi (a'zolar qoladi).")) void run("code", () => apiPost(`/staff/classes/${data.id}/code`, {}));
              }}
            >
              Yangi kod
            </button>
          </div>
        </section>

        {/* Sozlamalar */}
        <section className="border-[3px] border-ink bg-white p-4 sm:p-5" aria-label="Sinf sozlamalari">
          <p className="display-cond text-xl">Sozlamalar</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="label mb-1 block">Sinf nomi</span>
              <input className={field} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="block">
              <span className="label mb-1 block">Xona</span>
              <input className={field} value={room} maxLength={60} placeholder="109-xona" onChange={(e) => setRoom(e.target.value)} />
            </label>
            <label className="block sm:col-span-2">
              <span className="label mb-1 block">Onlayn guruh havolasi (ixtiyoriy)</span>
              <input className={field} value={helpLink} maxLength={300} inputMode="url" placeholder="https://t.me/…" onChange={(e) => setHelpLink(e.target.value)} />
              <span className="mt-1 block text-xs leading-snug opacity-80">
                Faqat https havola. Eslatma: Discord 13 yoshdan kichiklarga ruxsat bermaydi — kichik sinflar uchun Telegram guruh yoki maktab chatini qo&apos;ying.
              </span>
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className={cn(smallBase, "bg-ink text-paper hover:bg-acid hover:text-ink")} disabled={busy === "settings" || !name.trim()} onClick={saveSettings}>
              {busy === "settings" ? "…" : "Saqlash"}
            </button>
            {saved ? <span className="label">Saqlandi ✓</span> : null}
            <button
              type="button"
              className={cn(small, "ml-auto")}
              disabled={busy === "arch"}
              onClick={() => run("arch", () => apiPost(`/staff/classes/${data.id}/${data.archived ? "unarchive" : "archive"}`, {}))}
            >
              {data.archived ? "Arxivdan chiqarish" : "Arxivlash"}
            </button>
          </div>
        </section>
      </div>

      {/* Darslar */}
      <section className="mt-8" aria-labelledby="cls-lessons">
        <h2 id="cls-lessons" className="display-cond text-3xl">
          Darslar ({data.lessons.length})
        </h2>
        <div className="mt-3 border-[3px] border-ink bg-white p-3 sm:p-4">
          <p className="label mb-2">Darsingizni biriktiring</p>
          {myLessons.length === 0 ? (
            <p className="text-sm">
              Hali darsingiz yo&apos;q.{" "}
              <Link href="/teacher/lessons" className="font-bold underline">
                Dars yarating
              </Link>{" "}
              yoki{" "}
              <Link href="/teacher/library" className="font-bold underline">
                Izlan kutubxonasidan nusxa oling
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-2 md:grid-cols-[1fr_2fr_auto]">
              <input className={field} type="search" placeholder="Qidirish…" value={lessonQuery} onChange={(e) => setLessonQuery(e.target.value)} aria-label="Darslarim ichidan qidirish" />
              <select className={field} value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Biriktiriladigan dars">
                <option value="">— Dars tanlang ({candidates.length}) —</option>
                {candidates.slice(0, 300).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title} · {l.topic.levelCode} {l.published ? "" : "(qoralama)"}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={cn(smallBase, "justify-center bg-acid hover:bg-white")}
                disabled={!pick || busy === "add"}
                onClick={async () => {
                  if (await run("add", () => apiPost(`/staff/classes/${data.id}/lessons`, { lessonId: pick }))) setPick("");
                }}
              >
                Biriktirish
              </button>
            </div>
          )}
          <p className="mt-2 text-xs opacity-80">Qoralama dars o&apos;quvchilarga nashr qilingandan keyin ko&apos;rinadi.</p>
        </div>
        {data.lessons.length === 0 ? (
          <p className="mt-4 border-[3px] border-dashed border-ink bg-white p-4">Sinfga hali dars biriktirilmagan.</p>
        ) : (
          <ol className="mt-4 space-y-3">
            {data.lessons.map((l, i) => (
              <li key={l.id} className="flex flex-wrap items-center gap-3 border-[3px] border-ink bg-white p-3">
                <span className="grid size-8 shrink-0 place-items-center border-2 border-ink font-mono text-sm font-bold">{i + 1}</span>
                <div className="min-w-0 flex-1 basis-52">
                  <Link href={`/teacher/lessons/${l.id}`} className="block break-words font-display text-lg font-black leading-tight hover:underline">
                    {l.title}
                  </Link>
                  <p className="label mt-1 flex flex-wrap gap-x-3">
                    <span>
                      {l.levelCode} · {l.topicTitle}
                    </span>
                    <span>{l.published ? `${l.completedBy} / ${data.members.length} tugatgan` : "Qoralama — o'quvchilar ko'rmaydi"}</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Link href={`/teacher/lessons/${l.id}/present${l.published ? "" : "?source=draft"}`} className={small}>
                    Sinfda ko&apos;rsatish
                  </Link>
                  <button type="button" aria-label="Yuqoriga" className={small} disabled={i === 0 || !!busy} onClick={() => run("mv", () => apiPost(`/staff/classes/${data.id}/lessons/${l.id}/move/up`, {}))}>
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label="Pastga"
                    className={small}
                    disabled={i === data.lessons.length - 1 || !!busy}
                    onClick={() => run("mv", () => apiPost(`/staff/classes/${data.id}/lessons/${l.id}/move/down`, {}))}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={smallDanger}
                    disabled={!!busy}
                    onClick={() => {
                      if (window.confirm(`"${l.title}" sinfdan olib tashlansinmi? Dars o'zi o'chmaydi.`)) void run("rm", () => apiSend("DELETE", `/staff/classes/${data.id}/lessons/${l.id}`));
                    }}
                  >
                    Olib tashlash
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* O'quvchilar */}
      <section className="mt-10" aria-labelledby="cls-members">
        <h2 id="cls-members" className="display-cond text-3xl">
          O&apos;quvchilar ({data.members.length})
        </h2>
        {data.members.length === 0 ? (
          <p className="mt-3 border-[3px] border-dashed border-ink bg-white p-4">Hali hech kim qo&apos;shilmagan. Kodni o&apos;quvchilarga bering.</p>
        ) : (
          <ul className="mt-3 divide-y-[3px] divide-ink border-[3px] border-ink bg-white">
            {data.members.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="break-words font-bold">{m.name}</p>
                  <p className="label break-all">@{m.username}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="label tabular-nums">
                    {m.completedLessons} / {data.lessons.filter((l) => l.published).length} dars
                  </span>
                  <button
                    type="button"
                    className={smallDanger}
                    disabled={!!busy}
                    onClick={() => {
                      if (window.confirm(`${m.name} sinfdan chiqarilsinmi?`)) void run("member", () => apiSend("DELETE", `/staff/classes/${data.id}/members/${m.id}`));
                    }}
                  >
                    Chiqarish
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
