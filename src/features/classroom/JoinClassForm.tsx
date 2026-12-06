"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type SyntheticEvent } from "react";
import { apiPost } from "@/lib/api";
import { cn } from "@/lib/cn";

/** Ustoz bergan 6 belgili kod bilan sinfga qo'shilish. */
export function JoinClassForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState<string | null>(null);
  const id = useId();

  const submit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setJoined(null);
    const r = await apiPost<{ id: string; name: string; already: boolean }>("/learning/classes/join", { code });
    setBusy(false);
    if (!r.ok) {
      setError(r.status === 429 ? "Juda ko'p urinish. Bir daqiqadan keyin qayta urinib ko'ring" : (r.fieldErrors.code && r.message) || r.message);
      return;
    }
    setJoined(r.data.already ? `Siz allaqachon "${r.data.name}" sinfidasiz` : `"${r.data.name}" sinfiga qo'shildingiz ✓`);
    setCode("");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className={cn("border-[3px] border-ink bg-white p-4", !compact && "sm:p-5")} aria-labelledby={`${id}-t`}>
      <p id={`${id}-t`} className="font-display text-lg font-black uppercase">
        Sinfga qo&apos;shilish
      </p>
      <p className="mt-1 text-sm">Ustozingiz bergan 6 belgili kodni yozing.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <label htmlFor={`${id}-c`} className="sr-only">
          Sinf kodi
        </label>
        <input
          id={`${id}-c`}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-\s]/g, "").slice(0, 9))}
          placeholder="Masalan: K7MP2Q"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          inputMode="text"
          className="min-w-0 flex-1 basis-40 border-[3px] border-ink bg-paper px-3 py-2.5 font-mono text-lg font-bold tracking-[0.2em] outline-none focus:bg-acid/30"
        />
        <button
          type="submit"
          disabled={busy || code.replace(/[\s-]/g, "").length < 6}
          className="shrink-0 border-[3px] border-ink bg-ink px-4 py-2.5 font-display font-black uppercase text-paper hover:bg-acid hover:text-ink disabled:opacity-40"
        >
          {busy ? "…" : "Qo'shilish"}
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-2 border-[3px] border-ink bg-tomato p-2 text-sm font-semibold">
          {error}
        </p>
      ) : null}
      {joined ? (
        <p role="status" className="mt-2 border-[3px] border-ink bg-acid p-2 text-sm font-semibold">
          {joined}
        </p>
      ) : null}
    </form>
  );
}
