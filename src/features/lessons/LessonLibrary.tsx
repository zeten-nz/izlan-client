"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";

export type LibraryLesson = {
  id: string;
  title: string;
  pages: number;
  topic: { id: string; title: string; ord: number; levelCode: string; directionId: string; directionTitle: string };
};

const sel = "w-full border-[3px] border-ink bg-white px-3 py-2 font-medium outline-none focus:bg-acid/40";
const norm = (s: string) => s.toLocaleLowerCase("uz").replace(/[ʻʼ‘’`´]/g, "'");
const PAGE = 30;

/**
 * Izlan kutubxonasi: nashr qilingan rasmiy darslar. "Nusxa olish" — ustozga o'z (sinf) darsi sifatida qoralama
 * yaratadi; asl dars o'zgarmaydi, ustoz nusxani erkin tahrirlaydi.
 */
export function LessonLibrary({ lessons }: { lessons: LibraryLesson[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [dir, setDir] = useState("");
  const [level, setLevel] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const dirs = useMemo(() => [...new Map(lessons.map((l) => [l.topic.directionId, l.topic.directionTitle])).entries()], [lessons]);
  const levels = useMemo(() => [...new Set(lessons.filter((l) => !dir || l.topic.directionId === dir).map((l) => l.topic.levelCode))], [lessons, dir]);
  const filtered = useMemo(() => {
    const s = norm(q.trim());
    return lessons.filter(
      (l) => (!dir || l.topic.directionId === dir) && (!level || l.topic.levelCode === level) && (!s || norm(l.title).includes(s) || norm(l.topic.title).includes(s)),
    );
  }, [lessons, q, dir, level]);

  const copy = async (id: string) => {
    setBusy(id);
    setError(null);
    const r = await apiPost<{ id: string }>(`/staff/library/${id}/copy`, {});
    if (r.ok) router.push(`/teacher/lessons/${r.data.id}`);
    else {
      setBusy(null);
      setError(r.message);
    }
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-8 sm:py-12">
      <p className="label">Ustoz paneli</p>
      <h1 className="display mt-2 text-[clamp(32px,6vw,72px)]">
        Kutubxona<span className="text-tomato">.</span>
      </h1>
      <p className="mt-2 max-w-2xl text-lg leading-snug">
        Izlanning tayyor darslari. Nusxa oling — u sizning darsingiz bo&apos;ladi: o&apos;zgartiring, eslatma yozing va sinfingizga biriktiring.
      </p>

      <div className="mt-6 grid gap-3 border-[3px] border-ink bg-white p-3 sm:p-4 md:grid-cols-[2fr_1fr_1fr]">
        <label className="block">
          <span className="label mb-1 block">Qidiruv</span>
          <input type="search" className={sel} value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder="Dars yoki mavzu…" />
        </label>
        <label className="block">
          <span className="label mb-1 block">Yo&apos;nalish</span>
          <select className={sel} value={dir} onChange={(e) => { setDir(e.target.value); setLevel(""); setLimit(PAGE); }}>
            <option value="">Hammasi</option>
            {dirs.map(([id, t]) => (
              <option key={id} value={id}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label mb-1 block">Daraja</span>
          <select className={sel} value={level} onChange={(e) => { setLevel(e.target.value); setLimit(PAGE); }}>
            <option value="">Hammasi</option>
            {levels.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? (
        <p role="alert" className="mt-4 border-[3px] border-ink bg-tomato p-3 font-semibold">
          {error}
        </p>
      ) : null}

      {lessons.length === 0 ? (
        <p className="mt-8 border-[3px] border-dashed border-ink bg-white p-6 text-lg">Kutubxonada hali nashr qilingan dars yo&apos;q.</p>
      ) : filtered.length === 0 ? (
        <p className="mt-8 border-[3px] border-dashed border-ink bg-white p-6 text-lg">Hech narsa topilmadi.</p>
      ) : (
        <>
          <p className="label mt-6">{filtered.length} ta dars</p>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {filtered.slice(0, limit).map((l) => (
              <li key={l.id} className="flex flex-col justify-between gap-3 border-[3px] border-ink bg-white p-4">
                <div className="min-w-0">
                  <p className="break-words font-display text-xl font-black leading-tight">{l.title}</p>
                  <p className="label mt-1 break-words">
                    {l.topic.directionTitle} · {l.topic.levelCode} · {l.topic.ord}. {l.topic.title} · {l.pages} sahifa
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => copy(l.id)}
                  className={cn("self-start border-[3px] border-ink px-3 py-1.5 text-sm font-black uppercase disabled:opacity-50", busy === l.id ? "bg-paper" : "bg-acid hover:bg-white")}
                >
                  {busy === l.id ? "Nusxa olinmoqda…" : "Nusxa olish →"}
                </button>
              </li>
            ))}
          </ul>
          {filtered.length > limit ? (
            <button type="button" className="mt-4 border-[3px] border-ink bg-white px-4 py-2 font-bold hover:bg-acid" onClick={() => setLimit((n) => n + PAGE)}>
              Yana ko&apos;rsatish ({filtered.length - limit})
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
