"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { BOARD_ANCHOR_ATTR, COLORS, MAX_STROKE_COORDS, TOOL_WIDTH, arrowPath, eraseAt, freehandPath, shouldAppend, toStage, type Stroke, type Tool } from "./geometry";

export type BoardStrokes = Record<string, Stroke[]>;
type SaveState = "idle" | "saving" | "saved" | "error";
type Frame = { left: number; top: number; unit: number };
type Mode = Tool | "eraser";


const TOOLS: { id: Mode; label: string; key: string; icon: ReactNode }[] = [
  {
    id: "pen",
    label: "Ruchka",
    key: "P",
    icon: <path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />,
  },
  {
    id: "marker",
    label: "Qalin ruchka",
    key: "M",
    icon: <path d="M5 19l2-6 8-8 4 4-8 8-6 2zM13 7l4 4" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinejoin="round" />,
  },
  {
    id: "highlighter",
    label: "Belgilagich (marker)",
    key: "H",
    icon: (
      <>
        <rect x="3" y="15" width="18" height="5" fill="currentColor" opacity=".35" />
        <path d="M8 14l7-9 4 3-7 9H8v-3z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      </>
    ),
  },
  {
    id: "arrow",
    label: "Strelka",
    key: "A",
    icon: <path d="M4 20L19 5M10 5h9v9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" />,
  },
  {
    id: "eraser",
    label: "O'chirg'ich",
    key: "E",
    icon: <path d="M3 17l8-9 8 7-5 5H8l-5-3zM9 20h12M7 12l7 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />,
  },
];

// cn() klasslarni birlashtirmaydi: fon rangi alohida beriladi
/* v2: yumshoq panel; Maksimalizmda 2–3px qora ramka. Proyektorda o'qilishi uchun yirik (44–48px) va kontrastli. */
const btnBase =
  "shrink-0 rounded-[12px] font-semibold text-fg transition-colors hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-35 max:rounded-none max:border-2 max:border-fg max:hover:bg-brand-100";
// Telefonda 40px (barmoq uchun yetarli), kattaroq ekranda 48px
const btn = `${btnBase} grid size-11 place-items-center bg-surface sm:size-12`;
const toolBtn = `${btnBase} grid size-11 place-items-center sm:size-12`;
const textBtn = `${btnBase} inline-flex h-11 items-center gap-1.5 bg-surface px-3 text-small sm:h-12`;
const sep = "hidden h-8 w-px bg-line sm:block max:w-0.5 max:bg-fg";

function StrokeView({ s }: { s: Stroke }) {
  const d = s.tool === "arrow" ? arrowPath(s.points, s.width) : freehandPath(s.points);
  return (
    <path
      d={d}
      fill="none"
      stroke={s.color}
      strokeWidth={s.width}
      strokeLinecap={s.tool === "highlighter" ? "square" : "round"}
      strokeLinejoin="round"
      opacity={s.tool === "highlighter" ? 0.35 : 1}
    />
  );
}

/** Langar elementidan sahnaning ekrandagi o'rni. */
function readFrame(root: HTMLElement | null): Frame | null {
  const el = root?.querySelector<HTMLElement>(`[${BOARD_ANCHOR_ATTR}]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const inset = Number(el.dataset.inset ?? 0);
  const unit = Number(el.dataset.unit ?? 1);
  return { left: r.left + inset, top: r.top + inset, unit: unit > 0 ? unit : 1 };
}

type Props = {
  active: boolean;
  onClose: () => void;
  /** Sahna langari shu element ichidan qidiriladi */
  rootRef: React.RefObject<HTMLElement | null>;
  pageId: string;
  pageLabel: string;
  onPrev?: () => void;
  onNext?: () => void;
  canPrev?: boolean;
  canNext?: boolean;
  /** Saqlangan yozuvlar (faqat ustoz taqdimotida) */
  initial?: BoardStrokes;
  /** Berilsa — yozuvlar serverga saqlanadi (ustoz). Berilmasa — faqat shu oynada (o'quvchi). */
  onSave?: (pageId: string, strokes: Stroke[]) => Promise<boolean>;
};

/**
 * Doska: yoqilganda dars "qotadi" (sahifa aylanmaydi, audio to'xtaydi, bloklar bosilmaydi) va ustidan butun ekran
 * bo'ylab chizish mumkin. O'chirilganda yozuvlar yashirinadi, dars avvalgidek ishlaydi; qayta yoqilganda qaytadi.
 */
export function Board({ active, onClose, rootRef, pageId, pageLabel, onPrev, onNext, canPrev, canNext, initial, onSave }: Props) {
  const [strokes, setStrokes] = useState<BoardStrokes>(() => initial ?? {});
  // Qaytarish tarixi sahifa bo'yicha (state: tugmalar holati render'da o'qiladi)
  const [history, setHistory] = useState<Record<string, { past: Stroke[][]; future: Stroke[][] }>>({});
  const [mode, setMode] = useState<Mode>("pen");
  const [color, setColor] = useState<string>(COLORS[1].id);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [drawing, setDrawing] = useState<Stroke | null>(null);
  const drawingRef = useRef<Stroke | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  // Asboblar panelini yig'ish: telefonda chizish uchun ekran bo'shaydi
  const [collapsed, setCollapsed] = useState(false);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pending = useRef<Record<string, Stroke[]>>({});

  const page = strokes[pageId] ?? [];
  const hist = history[pageId] ?? { past: [], future: [] };

  // ───────────── Saqlash (debounce, sahifa bo'yicha) ─────────────
  const flushPage = useCallback(
    async (pid: string) => {
      if (!onSave) return;
      clearTimeout(timers.current[pid]);
      const data = pending.current[pid];
      if (!data) return;
      delete pending.current[pid];
      setSave("saving");
      const ok = await onSave(pid, data);
      setSave(ok ? "saved" : "error");
      if (!ok) pending.current[pid] = pending.current[pid] ?? data; // keyingi o'zgarishda qayta urinadi
    },
    [onSave],
  );
  const queueSave = useCallback(
    (pid: string, data: Stroke[]) => {
      if (!onSave) return;
      pending.current[pid] = data;
      clearTimeout(timers.current[pid]);
      timers.current[pid] = setTimeout(() => void flushPage(pid), 700);
    },
    [onSave, flushPage],
  );
  const flushAll = useCallback(() => Promise.all(Object.keys(pending.current).map((pid) => flushPage(pid))), [flushPage]);

  const commit = useCallback(
    (next: Stroke[]) => {
      const cur = strokes[pageId] ?? [];
      setHistory((all) => {
        const h = all[pageId] ?? { past: [], future: [] };
        return { ...all, [pageId]: { past: [...h.past, cur].slice(-100), future: [] } };
      });
      setStrokes((s) => ({ ...s, [pageId]: next }));
      queueSave(pageId, next);
    },
    [pageId, strokes, queueSave],
  );
  const undo = useCallback(() => {
    const h = history[pageId];
    if (!h?.past.length) return;
    const prev = h.past[h.past.length - 1];
    setHistory((all) => ({ ...all, [pageId]: { past: h.past.slice(0, -1), future: [...h.future, strokes[pageId] ?? []] } }));
    setStrokes((s) => ({ ...s, [pageId]: prev }));
    queueSave(pageId, prev);
  }, [pageId, strokes, history, queueSave]);
  const redo = useCallback(() => {
    const h = history[pageId];
    if (!h?.future.length) return;
    const next = h.future[h.future.length - 1];
    setHistory((all) => ({ ...all, [pageId]: { past: [...h.past, strokes[pageId] ?? []], future: h.future.slice(0, -1) } }));
    setStrokes((s) => ({ ...s, [pageId]: next }));
    queueSave(pageId, next);
  }, [pageId, strokes, history, queueSave]);
  const clear = useCallback(() => {
    if ((strokes[pageId] ?? []).length) commit([]);
  }, [strokes, pageId, commit]);

  // ───────────── "Qotirish": aylantirish va media to'xtaydi ─────────────
  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    const prevBody = document.body.style.overflow;
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.querySelectorAll<HTMLMediaElement>("audio, video").forEach((m) => m.pause());
    const blur = document.activeElement as HTMLElement | null;
    blur?.blur?.();
    return () => {
      html.style.overflow = prevOverflow;
      document.body.style.overflow = prevBody;
    };
  }, [active]);

  // Yopilganda kutilayotgan saqlashlar darhol yuboriladi
  useEffect(() => {
    if (!active) void flushAll();
  }, [active, flushAll]);
  useEffect(() => {
    const t = timers.current;
    return () => {
      Object.values(t).forEach(clearTimeout);
    };
  }, []);

  // Sahna o'rnini kuzatamiz (sahifa almashsa, oyna o'lchami o'zgarsa, rasm yuklansa)
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = "";
    const tick = () => {
      const f = readFrame(rootRef.current);
      const key = f ? `${f.left.toFixed(1)}|${f.top.toFixed(1)}|${f.unit.toFixed(4)}` : "";
      if (key !== last) {
        last = key;
        setFrame(f);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [active, rootRef]);

  // ───────────── Klaviatura ─────────────
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      let handled = true;
      if (k === "escape") onClose();
      else if (mod && k === "z") (e.shiftKey ? redo : undo)();
      else if (mod && k === "y") redo();
      else if (!mod && k === "p") setMode("pen");
      else if (!mod && k === "m") setMode("marker");
      else if (!mod && k === "h") setMode("highlighter");
      else if (!mod && k === "a") setMode("arrow");
      else if (!mod && k === "e") setMode("eraser");
      else if ((k === "pagedown" || k === "arrowright") && canNext) onNext?.();
      else if ((k === "pageup" || k === "arrowleft") && canPrev) onPrev?.();
      else handled = false;
      if (handled) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active, onClose, undo, redo, canNext, canPrev, onNext, onPrev]);

  // ───────────── Chizish ─────────────
  const pointFrom = (e: { clientX: number; clientY: number }) => (frame ? toStage(e.clientX, e.clientY, frame) : null);
  const eraseRadius = frame ? 10 / frame.unit : 10;

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const p = pointFrom(e);
    if (!p) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (mode === "eraser") {
      const next = eraseAt(page, p[0], p[1], eraseRadius);
      if (next !== page) commit(next);
      drawingRef.current = { tool: "pen", color: "", width: 0, points: [] }; // o'chirg'ich harakati belgisi
      return;
    }
    const s: Stroke = { tool: mode, color: mode === "highlighter" && color === COLORS[0].id ? COLORS[4].id : color, width: TOOL_WIDTH[mode], points: [p[0], p[1]] };
    if (mode === "arrow") s.points.push(p[0], p[1]);
    drawingRef.current = s;
    setDrawing(s);
  };

  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const cur = drawingRef.current;
    if (!cur) return;
    const events = (e.nativeEvent.getCoalescedEvents?.() ?? []).length ? e.nativeEvent.getCoalescedEvents() : [e.nativeEvent];
    if (mode === "eraser") {
      let next = strokes[pageId] ?? [];
      for (const ev of events) {
        const p = pointFrom(ev);
        if (p) next = eraseAt(next, p[0], p[1], eraseRadius);
      }
      if (next !== (strokes[pageId] ?? [])) commit(next);
      return;
    }
    const pts = [...cur.points];
    if (cur.tool === "arrow") {
      const p = pointFrom(e);
      if (p) pts.splice(2, 2, p[0], p[1]);
    } else {
      for (const ev of events) {
        const p = pointFrom(ev);
        if (p && shouldAppend(pts, p[0], p[1]) && pts.length < MAX_STROKE_COORDS) pts.push(p[0], p[1]);
      }
    }
    const next = { ...cur, points: pts };
    drawingRef.current = next;
    setDrawing(next);
  };

  const onUp = () => {
    const cur = drawingRef.current;
    drawingRef.current = null;
    setDrawing(null);
    if (!cur || mode === "eraser" || cur.points.length < 2) return;
    // Juda qisqa strelka (shunchaki bosish) — tashlanadi
    if (cur.tool === "arrow" && Math.hypot(cur.points[2] - cur.points[0], cur.points[3] - cur.points[1]) < 8) return;
    commit([...page, cur]);
  };

  if (!active) return null;

  const cursor = mode === "eraser" ? "cell" : "crosshair";
  return (
    <>
      {/* Doska qatlami: butun ekran, ostidagi dars bosilmaydi */}
      <svg
        data-testid="board-surface"
        className="fixed inset-0 z-[70] h-[100dvh] w-screen"
        style={{ touchAction: "none", cursor }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        aria-label="Doska: chizish maydoni"
        role="img"
      >
        {frame ? (
          <g transform={`translate(${frame.left} ${frame.top}) scale(${frame.unit})`}>
            {page.map((s, i) => (
              <StrokeView key={i} s={s} />
            ))}
            {drawing ? <StrokeView s={drawing} /> : null}
          </g>
        ) : null}
      </svg>
      {/* Doska yoqilganini bildiruvchi ramka */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[71] border-[6px] border-brand-300 max:border-brand-500" />

      <div
        role="toolbar"
        aria-label="Doska asboblari"
        data-testid="board-toolbar"
        className={cn(
          "v2-root fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-[80] mx-auto flex flex-wrap items-center justify-center gap-1.5 rounded-[20px] bg-surface p-1.5 font-v2 text-fg shadow-raised ring-1 ring-line sm:gap-2 sm:p-2 max:rounded-none max:border-[3px] max:border-fg max:shadow-[5px_5px_0_0_var(--color-fg)] max:ring-0",
          collapsed ? "inset-x-0 w-max max-w-[calc(100vw-1rem)]" : "inset-x-2 w-max max-w-[calc(100vw-1rem)]",
        )}
      >
        {collapsed ? (
          <>
            <button type="button" className={cn(textBtn, "bg-brand-300 text-fg-on-brand hover:bg-brand-200 max:hover:bg-brand-200")} onClick={() => setCollapsed(false)} aria-expanded={false} title="Asboblarni ochish">
              <Icon name="pen" size={18} />
              Asboblar
            </button>
            <button type="button" className={btn} onClick={undo} disabled={!hist.past.length} aria-label="Qaytarish" title="Qaytarish (Ctrl+Z)">
              <Icon name="undo" size={22} />
            </button>
            <button type="button" onClick={onClose} className={cn(textBtn, "bg-fg text-fg-inverse hover:bg-fg/85 max:hover:bg-fg/85")} title="Doskani yopish (Esc)">
              <Icon name="close" size={18} />
              Yopish
            </button>
          </>
        ) : (
          <>
        <div className="flex flex-wrap items-center gap-1.5">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={mode === t.id}
              aria-label={t.label}
              title={`${t.label} (${t.key})`}
              onClick={() => setMode(t.id)}
              className={cn(toolBtn, mode === t.id ? "bg-brand-300 text-fg-on-brand ring-2 ring-inset ring-brand-700 hover:bg-brand-300 max:bg-brand-300 max:ring-0" : "bg-surface")}
            >
              <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
                {t.icon}
              </svg>
            </button>
          ))}
        </div>
        <span aria-hidden className={sep} />
        <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rang">
          {COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={color === c.id}
              aria-label={c.label}
              title={c.label}
              onClick={() => {
                setColor(c.id);
                if (mode === "eraser") setMode("pen");
              }}
              className={cn("size-8 shrink-0 rounded-full ring-2 ring-inset ring-black/15 sm:size-9 max:rounded-none max:border-2 max:border-fg max:ring-0", color === c.id && "outline-[3px] outline-offset-2 outline-fg")}
              style={{ background: c.id }}
            />
          ))}
        </div>
        <span aria-hidden className={sep} />
        <div className="flex items-center gap-1">
          <button type="button" className={btn} onClick={undo} disabled={!hist.past.length} aria-label="Qaytarish" title="Qaytarish (Ctrl+Z)">
            <Icon name="undo" size={22} />
          </button>
          <button type="button" className={btn} onClick={redo} disabled={!hist.future.length} aria-label="Qayta bajarish" title="Qayta bajarish (Ctrl+Y)">
            <Icon name="redo" size={22} />
          </button>
          <button type="button" className={textBtn} onClick={clear} disabled={!page.length} title="Shu sahifadagi yozuvlarni tozalash">
            <Icon name="trash" size={18} />
            Tozalash
          </button>
        </div>
        {onPrev || onNext ? (
          <div className="flex items-center gap-1">
            <span aria-hidden className={cn(sep, "mr-1")} />
            <button type="button" className={btn} onClick={onPrev} disabled={!canPrev} aria-label="Oldingi sahifa" title="Oldingi sahifa (PageUp)">
              <Icon name="chevron-left" size={24} />
            </button>
            <span className="min-w-12 text-center text-small font-bold tabular-nums">{pageLabel}</span>
            <button type="button" className={btn} onClick={onNext} disabled={!canNext} aria-label="Keyingi sahifa" title="Keyingi sahifa (PageDown)">
              <Icon name="chevron-right" size={24} />
            </button>
          </div>
        ) : null}
        {onSave ? (
          <span role="status" className={cn("min-w-[92px] text-center text-caption", save === "error" ? "font-semibold text-danger-700" : "text-fg-muted")} data-testid="board-save">
            {save === "saving" ? "Saqlanmoqda…" : save === "saved" ? "Saqlandi ✓" : save === "error" ? "Saqlanmadi!" : "Saqlanadi"}
          </span>
        ) : null}
        <button type="button" className={textBtn} onClick={() => setCollapsed(true)} aria-expanded title="Panelni yig'ish">
          <Icon name="minimize" size={18} />
          Yig&apos;ish
        </button>
        <button type="button" onClick={onClose} className={cn(textBtn, "bg-fg text-fg-inverse hover:bg-fg/85 max:hover:bg-fg/85")} title="Doskani yopish (Esc)">
          <Icon name="close" size={18} />
          Doskani yopish
        </button>
          </>
        )}
      </div>
    </>
  );
}
