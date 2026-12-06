"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { Badge, Button } from "@/components/ui-v2";
import { Field } from "@/features/auth/components/fields";
import { V2_FIELD } from "@/features/auth/components/field-classes";
import { apiPost, apiSend } from "@/lib/api";
import { cn } from "@/lib/cn";

type Q = { id: string; text: string; options: { id: string; text: string }[]; correctId: string };

export type EditorData = {
  topic: { id: string; title: string };
  quiz: { id: string; title: string; draft: { rev: number; questions: Q[] } | null; published: { publishedAt: string; count: number } | null } | null;
};

const uid = () => `q${Math.random().toString(36).slice(2, 9)}`;
const blank = (): Q => ({
  id: uid(),
  text: "",
  options: [
    { id: "a", text: "" },
    { id: "b", text: "" },
  ],
  correctId: "a",
});

const iconBtn =
  "inline-grid size-11 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-danger-700 disabled:opacity-35 max:rounded-none max:border-2 max:border-fg max:text-fg";

/**
 * Ustoz: mavzu testi muharriri (U3.5). Savol kartalari, to'g'ri javob — variant yonidagi doira; pastda yopishqoq
 * amallar paneli. Saqlash/nashr serverda tekshiriladi (vakolat, tuzilma). Natija hisobi o'quvchi tomonda emas.
 */
export function QuizEditor({ data }: { data: EditorData }) {
  const [title, setTitle] = useState(data.quiz?.title ?? `${data.topic.title}: test`);
  const [qs, setQs] = useState<Q[]>(data.quiz?.draft?.questions?.length ? data.quiz.draft.questions : [blank(), blank(), blank()]);
  const [rev, setRev] = useState<number | undefined>(data.quiz?.draft?.rev);
  const [published, setPublished] = useState(data.quiz?.published ?? null);
  const [busy, setBusy] = useState<"save" | "publish" | null>(null);
  const [dirty, setDirty] = useState(false);

  const edit = (f: (a: Q[]) => Q[]) => {
    setQs(f);
    setDirty(true);
  };
  const patch = (i: number, p: Partial<Q>) => edit((a) => a.map((q, k) => (k === i ? { ...q, ...p } : q)));

  async function save(quiet = false): Promise<boolean> {
    setBusy("save");
    const r = await apiSend<{ rev: number }>("PUT", `/staff/quizzes/topic/${data.topic.id}`, { title, questions: qs, ...(rev !== undefined && { rev }) });
    setBusy(null);
    if (r.ok) {
      setRev(r.data.rev);
      setDirty(false);
      if (!quiet) toast.success("Qoralama saqlandi");
      return true;
    }
    toast.error(r.message);
    return false;
  }

  async function publish() {
    if (!(await save(true))) return;
    setBusy("publish");
    const r = await apiPost<{ count: number }>(`/staff/quizzes/topic/${data.topic.id}/publish`, {});
    setBusy(null);
    if (r.ok) {
      setPublished({ publishedAt: new Date().toISOString(), count: r.data.count });
      toast.success(`Nashr qilindi (${r.data.count} ta savol)`);
    } else toast.error(r.message);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" aria-live="polite">
        {published ? <Badge tone="success" icon="check">Nashrda: {published.count} ta savol</Badge> : <Badge>Hali nashr qilinmagan</Badge>}
        {dirty ? <Badge tone="warning">Saqlanmagan o&apos;zgarishlar</Badge> : rev !== undefined ? <Badge>Qoralama saqlangan</Badge> : null}
      </div>

      <Field
        label="Test nomi"
        value={title}
        maxLength={120}
        onChange={(e) => {
          setTitle(e.target.value);
          setDirty(true);
        }}
      />

      <ol className="space-y-4">
        {qs.map((q, i) => (
          <li key={q.id} className="rounded-card bg-surface p-4 shadow-card ring-1 ring-inset ring-line/70 sm:p-5 max:border-[3px] max:border-fg max:ring-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-h2">{i + 1}-savol</span>
              <button type="button" className={iconBtn} aria-label={`${i + 1}-savolni o'chirish`} onClick={() => edit((a) => a.filter((_, k) => k !== i))} disabled={qs.length <= 1}>
                <Icon name="trash" size={18} />
              </button>
            </div>
            <div className="mt-3 space-y-4">
              <Field label="Savol matni" value={q.text} maxLength={500} onChange={(e) => patch(i, { text: e.target.value })} />
              <fieldset>
                <legend className="mb-1.5 text-small font-semibold">Variantlar — to&apos;g&apos;risini belgilang</legend>
                <div className="space-y-2">
                  {q.options.map((o, k) => {
                    const right = q.correctId === o.id;
                    return (
                      <div key={o.id} className="flex items-center gap-2">
                        <label
                          className={cn(
                            "inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-full ring-1 ring-inset max:rounded-none max:border-2 max:border-fg max:ring-0",
                            right ? "bg-success text-white ring-success max:bg-tint-mint max:text-fg" : "text-fg-subtle ring-line hover:bg-surface-2",
                          )}
                        >
                          <input
                            type="radio"
                            name={`correct-${q.id}`}
                            aria-label={`${k + 1}-variant to'g'ri`}
                            className="sr-only"
                            checked={right}
                            onChange={() => patch(i, { correctId: o.id })}
                          />
                          <Icon name="check" size={20} />
                        </label>
                        <input
                          className={cn(V2_FIELD.input, "h-11 min-w-0 rounded-[12px]", right && "ring-2 ring-success max:shadow-[4px_4px_0_0_var(--color-success)]")}
                          value={o.text}
                          maxLength={200}
                          aria-label={`${k + 1}-variant`}
                          placeholder={`${k + 1}-variant`}
                          onChange={(e) => patch(i, { options: q.options.map((x, j) => (j === k ? { ...x, text: e.target.value } : x)) })}
                        />
                        <button
                          type="button"
                          className={iconBtn}
                          disabled={q.options.length <= 2}
                          aria-label={`${k + 1}-variantni o'chirish`}
                          onClick={() => {
                            const options = q.options.filter((_, j) => j !== k);
                            patch(i, { options, correctId: options.some((x) => x.id === q.correctId) ? q.correctId : options[0].id });
                          }}
                        >
                          <Icon name="close" size={18} />
                        </button>
                      </div>
                    );
                  })}
                </div>
                {q.options.length < 6 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 h-11"
                    iconLeft="plus"
                    onClick={() => patch(i, { options: [...q.options, { id: `o${Math.random().toString(36).slice(2, 7)}`, text: "" }] })}
                  >
                    Variant qo&apos;shish
                  </Button>
                )}
              </fieldset>
            </div>
          </li>
        ))}
      </ol>

      <Button variant="secondary" block iconLeft="plus" disabled={qs.length >= 30} onClick={() => edit((a) => [...a, blank()])}>
        Savol qo&apos;shish
      </Button>
      <p className="text-small text-fg-muted">Nashr uchun kamida 3 ta savol kerak (ko&apos;pi bilan 30).</p>

      <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] z-20 -mx-4 flex gap-2 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur lg:bottom-4 lg:mx-0 lg:rounded-card lg:border lg:px-4 max:border-t-[3px] max:border-fg max:bg-canvas lg:max:border-[3px]">
        <Button variant="secondary" className="flex-1 sm:flex-none" loading={busy === "save"} disabled={busy !== null} onClick={() => void save()}>
          Saqlash
        </Button>
        <Button className="flex-1 sm:ml-auto sm:flex-none" loading={busy === "publish"} disabled={busy !== null} onClick={() => void publish()}>
          Nashr qilish
        </Button>
      </div>
    </div>
  );
}
