"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Button, IconButton } from "@/components/ui-v2";
import { apiGetJson, apiSend } from "@/lib/api";
import { cn } from "@/lib/cn";
import { GrammarRulesContext, type GrammarRuleInfo, type GrammarRulesState } from "../blocks/grammar-context";
import type { Block, BlockType, LessonDoc, Page } from "../types";
import { Canvas } from "./Canvas";
import { historyReducer, initHistory } from "./history";
import { Inspector, type Update } from "./Inspector";
import { duplicateBlock, duplicatePage, fitBlock, mapBlock, mapPage, newBlock, newPage, removeBlock, reorderZ } from "./ops";
import { PageList } from "./PageList";
import { PreviewRunner } from "./PreviewRunner";
import { PAGE_TEMPLATES } from "./templates";
import { BackToLessons } from "../TeacherLessons";

export type EditorInitial = {
  id: string;
  title: string;
  draft: { rev: number; doc: LessonDoc };
  published: { rev: number; at: string } | null;
};

type SaveState = "saved" | "dirty" | "saving" | "error" | "conflict";
type Issue = { path: string; message: string };

const PALETTE: { type: BlockType; label: string; icon: IconName }[] = [
  { type: "heading", label: "Sarlavha", icon: "heading" },
  { type: "text", label: "Matn", icon: "text" },
  { type: "callout", label: "Muhim", icon: "callout" },
  { type: "image", label: "Rasm", icon: "image" },
  { type: "audio", label: "Audio", icon: "audio" },
  { type: "choice", label: "Test", icon: "choice" },
  { type: "fillblank", label: "Bo'sh joy", icon: "blank" },
  { type: "grammarRef", label: "Grammatika", icon: "grammar" },
];

const SAVE_LABEL: Record<SaveState, string> = {
  saved: "Saqlandi",
  dirty: "O'zgarishlar bor…",
  saving: "Saqlanmoqda…",
  error: "Saqlanmadi!",
  conflict: "Boshqa joyda o'zgargan",
};

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};

function useMinWidth(px: number) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${px}px)`);
    const f = () => setOk(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [px]);
  return ok;
}

/**
 * Muharrir. Grammatika qoidalari ro'yxati serverdan olinadi (serverning o'z reyestri: faqat approved va faol til);
 * `grammarRegistryVersion` — shu client qurilgan reyestr versiyasi, nashr so'rovida server bilan solishtirish uchun yuboriladi.
 */
export function LessonEditor({ initial, grammarRegistryVersion }: { initial: EditorInitial; grammarRegistryVersion?: string }) {
  const [grammar, setGrammar] = useState<GrammarRulesState>({ rules: null, serverVersion: null, error: null });
  useEffect(() => {
    let live = true;
    apiGetJson<{ registryVersion: string | null; ok: boolean; rules: GrammarRuleInfo[] }>("/staff/grammar/rules").then((r) => {
      if (!live) return;
      if (!r.ok) return setGrammar({ rules: null, serverVersion: null, error: r.message });
      const stale = r.data.registryVersion && grammarRegistryVersion && r.data.registryVersion !== grammarRegistryVersion;
      setGrammar({
        rules: r.data.rules,
        serverVersion: r.data.registryVersion,
        error: !r.data.ok
          ? "Grammatika reyestri serverda yaroqsiz: qoidalarni hozir tanlab bo'lmaydi."
          : stale
            ? "Grammatika reyestri versiyasi server bilan mos emas: sahifani yangilang."
            : null,
      });
    });
    return () => {
      live = false;
    };
  }, [grammarRegistryVersion]);

  return (
    <GrammarRulesContext.Provider value={grammar}>
      <EditorInner initial={initial} grammarRegistryVersion={grammarRegistryVersion} />
    </GrammarRulesContext.Provider>
  );
}

function EditorInner({ initial, grammarRegistryVersion }: { initial: EditorInitial; grammarRegistryVersion?: string }) {
  const router = useRouter();
  // Q5 = A: muharrir 1024px dan (yotiq planshet, kompyuter); kichikroq ekranda — "kompyuterda oching"
  const wide = useMinWidth(1024);

  const [hist, dispatch] = useReducer(historyReducer, initial.draft.doc, initHistory);
  const doc = hist.doc;
  const [title, setTitle] = useState(initial.title);
  const [pageId, setPageId] = useState(initial.draft.doc.pages[0].id);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusToken, setFocusToken] = useState(0);
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [previewVersion, setPreviewVersion] = useState(0);
  const [save, setSave] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [published, setPublished] = useState(initial.published);
  const [dirtySincePublish, setDirtySincePublish] = useState(!initial.published || initial.published.rev !== initial.draft.rev);
  const [issues, setIssues] = useState<Issue[] | null>(null);
  const [publishing, setPublishing] = useState(false);

  const page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
  const block = page.blocks.find((b) => b.id === selectedId) ?? null;

  // ───────────── Tahrirlar ─────────────
  const commit = useCallback((next: LessonDoc, key?: string) => dispatch({ type: "commit", doc: next, key, now: Date.now() }), []);
  const updateBlock: Update = (f, key) => {
    if (!block) return;
    commit(mapBlock(doc, page.id, block.id, f), key);
  };
  const updatePage = (f: (p: Page) => Page, key?: string) => commit(mapPage(doc, page.id, f), key);

  const addBlock = (type: BlockType) => {
    const b = newBlock(type, page.blocks);
    commit(mapPage(doc, page.id, (p) => ({ ...p, blocks: [...p.blocks, b] })));
    setSelectedId(b.id);
    setFocusToken((n) => n + 1);
  };
  const deleteBlock = () => {
    if (!block) return;
    commit(removeBlock(doc, page.id, block.id));
    setSelectedId(null);
  };
  const dupBlock = () => {
    if (!block) return;
    const r = duplicateBlock(doc, page.id, block.id);
    commit(r.doc);
    setSelectedId(r.id);
  };
  const setFrame = (id: string, r: { x: number; y: number; w: number; h: number }) => commit(mapBlock(doc, page.id, id, (b) => fitBlock({ ...b, ...r }) as Block));

  const addPage = () => {
    const p = newPage();
    const i = doc.pages.findIndex((x) => x.id === page.id);
    commit({ ...doc, pages: [...doc.pages.slice(0, i + 1), p, ...doc.pages.slice(i + 1)] });
    setPageId(p.id);
    setSelectedId(null);
  };
  const addTemplatePage = (templateId: string) => {
    const t = PAGE_TEMPLATES.find((x) => x.id === templateId);
    if (!t) return;
    const p = t.build();
    const i = doc.pages.findIndex((x) => x.id === page.id);
    commit({ ...doc, pages: [...doc.pages.slice(0, i + 1), p, ...doc.pages.slice(i + 1)] });
    setPageId(p.id);
    setSelectedId(null);
  };
  const dupPage = (id: string) => {
    const r = duplicatePage(doc, id);
    commit(r.doc);
    if (r.id) setPageId(r.id);
    setSelectedId(null);
  };
  const delPage = (id: string) => {
    if (doc.pages.length <= 1) return;
    const p = doc.pages.find((x) => x.id === id);
    if (p && p.blocks.length > 0 && !window.confirm(`Bu sahifada ${p.blocks.length} ta element bor. O'chirilsinmi? (Ctrl+Z bilan qaytarish mumkin)`)) return;
    const i = doc.pages.findIndex((x) => x.id === id);
    const next = doc.pages.filter((x) => x.id !== id);
    commit({ ...doc, pages: next });
    if (id === pageId) setPageId(next[Math.min(i, next.length - 1)].id);
    setSelectedId(null);
  };

  // ───────────── Avtosaqlash ─────────────
  const docRef = useRef(doc);
  const titleRef = useRef(title);
  useEffect(() => {
    docRef.current = doc;
    titleRef.current = title;
  });
  const revRef = useRef(initial.draft.rev);
  const savedDoc = useRef(initial.draft.doc);
  const savedTitle = useRef(initial.title);
  const inflight = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const conflict = useRef(false);

  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    for (let i = 0; i < 5; i++) {
      if (conflict.current) return false;
      if (inflight.current) {
        await inflight.current;
        continue;
      }
      const d = docRef.current;
      const t = titleRef.current;
      if (d === savedDoc.current && t === savedTitle.current) return true;
      setSave("saving");
      const run = (async () => {
        const r = await apiSend<{ rev: number }>("PUT", `/staff/lessons/${initial.id}/draft`, { rev: revRef.current, title: t.trim() || undefined, doc: d });
        if (r.ok) {
          revRef.current = r.data.rev;
          savedDoc.current = d;
          savedTitle.current = t;
          setSaveError(null);
        } else if (r.status === 409) {
          conflict.current = true;
          setSave("conflict");
        } else {
          setSaveError(r.message);
          setSave("error");
          throw new Error(r.message);
        }
      })();
      inflight.current = run.catch(() => undefined).finally(() => (inflight.current = null));
      try {
        await run;
      } catch {
        return false;
      }
    }
    const clean = docRef.current === savedDoc.current && titleRef.current === savedTitle.current;
    if (clean) setSave("saved");
    return clean;
  }, [initial.id]);

  useEffect(() => {
    if (doc === savedDoc.current && title === savedTitle.current) return;
    setDirtySincePublish(true);
    if (conflict.current) return;
    setSave("dirty");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush().then((ok) => ok && setSave("saved")), 1000);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [doc, title, flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (docRef.current !== savedDoc.current || titleRef.current !== savedTitle.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // ───────────── Nashr ─────────────
  const publish = async () => {
    setPublishing(true);
    setIssues(null);
    const ok = await flush();
    if (!ok) {
      setPublishing(false);
      return;
    }
    try {
      const res = await fetch(`/api/staff/lessons/${initial.id}/publish`, {
        method: "POST",
        headers: grammarRegistryVersion ? { "x-grammar-registry": grammarRegistryVersion } : undefined,
      });
      const json = (await res.json().catch(() => null)) as { issues?: Issue[]; message?: string; rev?: number } | null;
      if (res.ok) {
        setPublished({ rev: json?.rev ?? revRef.current, at: new Date().toISOString() });
        setDirtySincePublish(false);
        toast.success("Dars nashr qilindi — o'quvchilar ko'ra oladi");
      } else {
        setIssues(json?.issues?.length ? json.issues : [{ path: "", message: json?.message ?? "Nashr qilib bo'lmadi" }]);
      }
    } catch {
      setIssues([{ path: "", message: "Server bilan aloqa yo'q" }]);
    }
    setPublishing(false);
  };

  const jumpTo = (path: string) => {
    const m = /^pages\.(\d+)(?:\.blocks\.(\d+))?/.exec(path);
    if (!m) return;
    const p = doc.pages[Number(m[1])];
    if (!p) return;
    setMode("edit");
    setPageId(p.id);
    setSelectedId(m[2] !== undefined ? (p.blocks[Number(m[2])]?.id ?? null) : null);
  };

  // ───────────── Klaviatura ─────────────
  useEffect(() => {
    if (mode !== "edit") return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === "z") {
        e.preventDefault();
        dispatch({ type: e.shiftKey ? "redo" : "undo" });
      } else if (mod && key === "y") {
        e.preventDefault();
        dispatch({ type: "redo" });
      } else if (mod && key === "d" && block) {
        e.preventDefault();
        dupBlock();
      } else if ((key === "delete" || key === "backspace") && block) {
        e.preventDefault();
        deleteBlock();
      } else if (key === "escape") {
        setSelectedId(null);
      } else if (block && key.startsWith("arrow")) {
        e.preventDefault();
        const s = e.shiftKey ? 10 : 1;
        const dx = key === "arrowleft" ? -s : key === "arrowright" ? s : 0;
        const dy = key === "arrowup" ? -s : key === "arrowdown" ? s : 0;
        commit(mapBlock(doc, page.id, block.id, (b) => fitBlock({ ...b, x: b.x + dx, y: b.y + dy })), `nudge:${block.id}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const reorderPages = useCallback((pages: Page[]) => commit({ ...doc, pages }), [commit, doc]);

  const openPresent = async () => {
    await flush();
    // Nashr bo'lmasa yoki qoralama oldinda bo'lsa — ustoz hozir tahrirlagan holatni ko'rsatamiz
    router.push(`/teacher/lessons/${initial.id}/present${!published || dirtySincePublish ? "?source=draft" : ""}`);
  };
  const togglePreview = async () => {
    if (mode === "edit") {
      await flush();
      setPreviewVersion((v) => v + 1);
      setMode("preview");
    } else setMode("edit");
  };

  if (wide === null) return <EditorSkeleton />;

  const preview =
    mode === "preview" ? (
      <div className="min-h-0 flex-1 overflow-y-auto bg-canvas">
        <PreviewRunner lessonId={initial.id} title={title} version={previewVersion} onBack={() => setMode("edit")} />
      </div>
    ) : null;

  // Telefon/kichik planshet: tahrirlash yo'q (Q5 = A), faqat ko'rib chiqish va sinfda ko'rsatish
  if (!wide) {
    if (preview) return <div className="flex min-h-dvh flex-col">{preview}</div>;
    return <DesktopOnly title={title} onPreview={() => void togglePreview()} onPresent={() => void openPresent()} />;
  }

  const pageIndex = doc.pages.findIndex((p) => p.id === page.id);
  const isPublishedClean = !!published && !dirtySincePublish;

  return (
    <div className="flex h-dvh flex-col">
      {/* Yuqori panel — yagona (sayt qobig'i yo'q) */}
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 max:border-b-[3px] max:border-fg">
        <BackToLessons className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-fg hover:bg-surface-2 max:rounded-none">
          <Icon name="arrow-left" size={22} label="Darslarim" />
        </BackToLessons>
        <input
          aria-label="Dars nomi"
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
          className="h-11 min-w-0 flex-1 truncate rounded-[12px] bg-transparent px-3 text-h3 font-bold text-fg outline-none ring-inset transition-colors placeholder:text-fg-subtle hover:bg-surface-2 focus:bg-surface-2 focus:ring-2 focus:ring-brand-500 max:rounded-none max:focus:ring-fg"
        />
        <SaveStatus save={save} />
        <div className="flex shrink-0 items-center border-x border-line px-1 max:border-x-2 max:border-fg">
          <IconButton icon="undo" label="Qaytarish (Ctrl+Z)" disabled={!hist.past.length || mode !== "edit"} onClick={() => dispatch({ type: "undo" })} className="disabled:opacity-30" />
          <IconButton icon="redo" label="Qayta bajarish (Ctrl+Shift+Z)" disabled={!hist.future.length || mode !== "edit"} onClick={() => dispatch({ type: "redo" })} className="disabled:opacity-30" />
        </div>
        <Button variant="ghost" iconLeft={mode === "edit" ? "eye" : "edit"} onClick={() => void togglePreview()} className="shrink-0 px-3.5">
          {mode === "edit" ? "Ko'rib chiqish" : "Tahrirlash"}
        </Button>
        <Button
          variant="secondary"
          iconLeft="present"
          data-testid="present-open"
          title="Darsni sinfda ekranda ko'rsatish: doska, ustoz eslatmalari"
          onClick={() => void openPresent()}
          className="shrink-0 px-4"
        >
          <span className="hidden xl:inline">Sinfda ko&apos;rsatish</span>
          <span className="xl:hidden">Sinfda</span>
        </Button>
        <Button
          variant={isPublishedClean ? "secondary" : "primary"}
          iconLeft={isPublishedClean ? "check" : undefined}
          loading={publishing}
          disabled={save === "conflict"}
          onClick={publish}
          data-testid="publish"
          className="shrink-0 px-4"
        >
          {isPublishedClean ? "Nashr qilingan" : "Nashr qilish"}
        </Button>
      </header>

      {save === "conflict" ? (
        <Alert>
          Bu dars boshqa oynada o&apos;zgartirilgan. Yangi o&apos;zgarishlarni yo&apos;qotmaslik uchun saqlash to&apos;xtatildi.{" "}
          <button type="button" className="font-semibold underline underline-offset-2" onClick={() => window.location.reload()}>
            Sahifani yangilash
          </button>
        </Alert>
      ) : null}
      {save === "error" && saveError ? (
        <Alert>
          {saveError}{" "}
          <button type="button" className="font-semibold underline underline-offset-2" onClick={() => void flush()}>
            Qayta urinish
          </button>
        </Alert>
      ) : null}
      {issues ? (
        <Alert onClose={() => setIssues(null)}>
          <p className="font-semibold">Nashr qilishdan oldin tuzating:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {issues.map((it, i) => (
              <li key={i}>
                {it.path ? (
                  <button type="button" className="text-left underline underline-offset-2" onClick={() => jumpTo(it.path)}>
                    {it.message}
                  </button>
                ) : (
                  it.message
                )}
              </li>
            ))}
          </ul>
        </Alert>
      ) : null}

      {preview ?? (
        <div className="grid min-h-0 flex-1 grid-cols-[212px_minmax(0,1fr)_300px] xl:grid-cols-[232px_minmax(0,1fr)_340px]">
          {/* Chap: elementlar + sahifalar */}
          <aside aria-label="Elementlar va sahifalar" className="min-h-0 overflow-y-auto border-r border-line bg-surface p-3 max:border-r-[3px] max:border-fg">
            <h2 className={sideTitle}>Elementlar</h2>
            <div className="grid grid-cols-2 gap-2">
              {PALETTE.map((p) => (
                <button
                  key={p.type}
                  type="button"
                  onClick={() => addBlock(p.type)}
                  className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-[12px] bg-surface-2 px-1 py-2 text-caption font-semibold text-fg transition-colors hover:bg-brand-50 active:scale-[0.97] max:rounded-none max:border-2 max:border-fg max:bg-surface max:hover:bg-brand-100"
                >
                  <Icon name={p.icon} size={22} />
                  {p.label}
                </button>
              ))}
            </div>
            <h2 className={cn(sideTitle, "mt-6")}>Sahifalar · {doc.pages.length}</h2>
            <PageList
              pages={doc.pages}
              currentId={page.id}
              horizontal={false}
              onSelect={(id) => {
                setPageId(id);
                setSelectedId(null);
              }}
              onAdd={addPage}
              onAddTemplate={addTemplatePage}
              onDuplicate={dupPage}
              onDelete={delPage}
              onReorder={reorderPages}
            />
          </aside>

          {/* Markaz: kanvas */}
          <section aria-label="Kanvas" className="min-h-0 min-w-0 overflow-y-auto bg-canvas p-5">
            <p className="mb-3 flex items-center gap-2 text-small font-semibold text-fg-muted">
              {pageIndex + 1}-sahifa
              {page.gate !== "free" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-caption text-fg ring-1 ring-inset ring-line max:rounded-none max:border-2 max:border-fg max:ring-0">
                  <Icon name="lock" size={14} />
                  o&apos;tish sharti bor
                </span>
              ) : null}
            </p>
            <Canvas
              page={page}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onFrame={setFrame}
              onOpenText={(id) => {
                setSelectedId(id);
                setFocusToken((n) => n + 1);
              }}
            />
            <p className="mt-4 text-caption text-fg-muted">
              Torting — surish · burchakdan torting — o&apos;lcham · Alt — yopishishsiz · strelkalar — 1px (Shift: 10px) · Ctrl+Z — qaytarish
            </p>
          </section>

          {/* O'ng: sozlamalar */}
          <aside aria-label="Sozlamalar" className="min-h-0 overflow-y-auto border-l border-line bg-surface p-4 max:border-l-[3px] max:border-fg">
            <Inspector
              page={page}
              block={block}
              onUpdate={updateBlock}
              onPage={updatePage}
              onDelete={deleteBlock}
              onDuplicate={dupBlock}
              onZ={(dir) => block && commit(reorderZ(doc, page.id, block.id, dir))}
              focusToken={focusToken}
            />
          </aside>
        </div>
      )}
    </div>
  );
}

const sideTitle = "mb-2 px-0.5 text-small font-semibold text-fg-muted max:font-bold max:text-fg";

function SaveStatus({ save }: { save: SaveState }) {
  const bad = save === "error" || save === "conflict";
  return (
    <span
      role="status"
      className={cn("hidden shrink-0 items-center gap-1.5 px-1 text-small md:inline-flex", bad ? "font-semibold text-danger-700" : "text-fg-muted")}
      data-testid="save-status"
    >
      <Icon name={save === "saved" ? "saved" : save === "saving" ? "spinner" : bad ? "info" : "edit"} size={18} className={cn(save === "saving" && "animate-spin", save === "saved" && "text-success")} />
      {SAVE_LABEL[save]}
    </span>
  );
}

function Alert({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <div role="alert" className="flex shrink-0 items-start gap-3 border-b border-danger/30 bg-danger/10 px-4 py-2.5 text-small text-danger-700 max:border-b-[3px] max:border-fg max:bg-danger/20 max:text-fg">
      <Icon name="info" size={20} className="mt-0.5" />
      <div className="min-w-0 flex-1">{children}</div>
      {onClose ? <IconButton icon="close" label="Yopish" onClick={onClose} className="-my-1.5 text-current" /> : null}
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="flex h-dvh flex-col" aria-busy>
      <div className="h-16 shrink-0 border-b border-line bg-surface max:border-b-[3px] max:border-fg" />
      <div className="grid flex-1 place-items-center text-small text-fg-muted">Yuklanmoqda…</div>
    </div>
  );
}

/** Q5 = A: muharrir faqat keng ekranda; telefonda — ko'rib chiqish va sinfda ko'rsatish. */
function DesktopOnly({ title, onPreview, onPresent }: { title: string; onPreview: () => void; onPresent: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 items-center gap-2 border-b border-line bg-surface px-2 max:border-b-[3px] max:border-fg">
        <BackToLessons className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-fg hover:bg-surface-2 max:rounded-none">
          <Icon name="arrow-left" size={22} label="Darslarim" />
        </BackToLessons>
        <p className="min-w-0 truncate text-body font-semibold">{title}</p>
      </header>
      <div className="mx-auto w-full max-w-md flex-1 px-4 py-10">
        <div className="rounded-card bg-surface p-6 text-center shadow-card ring-1 ring-inset ring-line/70 max:border-[3px] max:border-fg max:shadow-[6px_6px_0_0_var(--color-fg)] max:ring-0">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-brand-50 text-brand-800 max:rounded-none max:border-[3px] max:border-fg max:bg-brand-300 max:text-fg">
            <Icon name="monitor" size={32} />
          </span>
          <h1 className="mt-4 text-h2">Muharrir kompyuter uchun</h1>
          <p className="mt-2 text-body text-fg-muted">
            Darsni tahrirlash keng ekranda qulay va aniq. Kompyuterdan yoki yotiq planshetdan oching. Bu yerda darsni ko&apos;rib chiqishingiz yoki sinfda ko&apos;rsatishingiz mumkin.
          </p>
          <div className="mt-6 grid gap-3">
            <Button iconLeft="present" onClick={onPresent} data-testid="present-open">
              Sinfda ko&apos;rsatish
            </Button>
            <Button variant="secondary" iconLeft="eye" onClick={onPreview}>
              Ko&apos;rib chiqish
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
