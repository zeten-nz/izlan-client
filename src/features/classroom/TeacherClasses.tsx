"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SyntheticEvent } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { TeacherClassRow } from "./types";

export const field = "w-full border-[3px] border-ink bg-white px-3 py-2 font-medium outline-none focus:bg-acid/40";
/** cn() klasslarni birlashtirmaydi (tailwind-merge yo'q): fon va hover rangi har variantda faqat bir marta. */
export const smallBase = "inline-flex min-h-10 items-center border-[3px] border-ink px-3 py-1.5 text-sm font-bold disabled:opacity-40";
export const small = `${smallBase} bg-white hover:bg-acid`;
export const smallDanger = `${smallBase} bg-white hover:bg-tomato`;

/** Ustoz: sinflar ro'yxati va yangi sinf. */
export function TeacherClasses({ classes }: { classes: TeacherClassRow[] }) {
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

  const active = classes.filter((c) => !c.archived);
  const archived = classes.filter((c) => c.archived);

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-8 sm:py-12">
      <p className="label">Ustoz paneli</p>
      <h1 className="display mt-2 text-[clamp(32px,6vw,72px)]">
        Sinflarim<span className="text-tomato">.</span>
      </h1>
      <p className="mt-2 max-w-2xl text-lg leading-snug">
        Sinf yarating va o&apos;quvchilarga kodni bering. Ular darslaringizni o&apos;zi o&apos;tadi, tushunmagan sahifasidan sizga savol yuboradi.
      </p>

      <form onSubmit={create} className="mt-8 border-[3px] border-ink bg-acid p-4 shadow-[8px_8px_0_0_var(--color-ink)] sm:p-5">
        <p className="display-cond text-2xl">Yangi sinf</p>
        <div className="mt-3 grid gap-3 md:grid-cols-[2fr_1fr_auto] md:items-end">
          <label className="block">
            <span className="label mb-1 block">Sinf nomi</span>
            <input className={field} value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} placeholder="Masalan: 7-B ingliz tili" />
          </label>
          <label className="block">
            <span className="label mb-1 block">Xona (ixtiyoriy)</span>
            <input className={field} value={room} maxLength={60} onChange={(e) => setRoom(e.target.value)} placeholder="109-xona" />
          </label>
          <button type="submit" disabled={busy || !name.trim()} className={cn(buttonClasses("ink"), "disabled:opacity-50")}>
            {busy ? "…" : "Yaratish →"}
          </button>
        </div>
        {error ? (
          <p role="alert" className="mt-3 border-[3px] border-ink bg-tomato p-2 font-semibold">
            {error}
          </p>
        ) : null}
      </form>

      {classes.length === 0 ? (
        <p className="mt-8 border-[3px] border-dashed border-ink bg-white p-6 text-lg">Hali sinf yo&apos;q. Yuqorida birinchi sinfingizni yarating.</p>
      ) : (
        <>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {active.map((c) => (
              <ClassCard key={c.id} c={c} />
            ))}
          </ul>
          {archived.length ? (
            <details className="mt-8">
              <summary className="label cursor-pointer">Arxiv ({archived.length})</summary>
              <ul className="mt-4 grid gap-4 md:grid-cols-2">
                {archived.map((c) => (
                  <ClassCard key={c.id} c={c} />
                ))}
              </ul>
            </details>
          ) : null}
        </>
      )}
    </div>
  );
}

function ClassCard({ c }: { c: TeacherClassRow }) {
  return (
    <li>
      <Link
        href={`/teacher/classes/${c.id}`}
        className={cn("block border-[3px] border-ink p-4 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--color-ink)]", c.archived ? "bg-paper-2" : "bg-white")}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="display-cond min-w-0 break-words text-2xl">{c.name}</p>
          <span className="shrink-0 border-[3px] border-ink bg-paper px-2 py-0.5 font-mono text-sm font-bold tracking-widest">{c.joinCode}</span>
        </div>
        <p className="label mt-2 flex flex-wrap gap-x-3 gap-y-1">
          <span>{c.members} o&apos;quvchi</span>
          <span>{c.lessons} dars</span>
          {c.room ? <span>{c.room}</span> : null}
          {c.archived ? <span>arxivda</span> : null}
        </p>
        {c.openQuestions ? <p className="mt-2 inline-block border-[3px] border-ink bg-tomato px-2 py-0.5 text-sm font-black">{c.openQuestions} ta javobsiz savol</p> : null}
      </Link>
    </li>
  );
}
