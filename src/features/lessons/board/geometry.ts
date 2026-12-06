/**
 * Doska geometriyasi (sof funksiyalar). Koordinatalar SAHNA birligida: sahna 1600x900, chap-yuqori burchak = (0,0).
 * Shu sababli ekran/proyektor o'lchami o'zgarsa ham chiziq kontentga nisbatan joyida qoladi.
 */
/** Sahna langari: PageView shu atribut bilan belgilaydi (data-unit = 1 sahna birligi px da, data-inset = ramka qalinligi). */
export const BOARD_ANCHOR_ATTR = "data-board-anchor";

export type Tool = "pen" | "marker" | "highlighter" | "arrow";
export type Stroke = { tool: Tool; color: string; width: number; points: number[] };

/** Asbob → chiziq qalinligi (sahna birligida). */
export const TOOL_WIDTH: Record<Tool, number> = { pen: 4, marker: 12, highlighter: 30, arrow: 6 };

export const COLORS = [
  { id: "#0b0b0b", label: "Qora" },
  { id: "#ff4a22", label: "Qizil" },
  { id: "#2a3bff", label: "Ko'k" },
  { id: "#0f9d58", label: "Yashil" },
  { id: "#ffd400", label: "Sariq" },
] as const;

/** Bitta chiziqda ko'pi bilan shuncha koordinata (server cheklovi 4000) — juda uzun chiziq bo'linadi. */
export const MAX_STROKE_COORDS = 3998;

/** Ekran nuqtasi → sahna nuqtasi. `frame` — sahnaning ekrandagi chap-yuqori nuqtasi va 1 sahna birligi = unit px. */
export function toStage(clientX: number, clientY: number, frame: { left: number; top: number; unit: number }): [number, number] {
  const u = frame.unit || 1;
  return [round1((clientX - frame.left) / u), round1((clientY - frame.top) / u)];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Nuqtalar orasidagi masofa kichik bo'lsa qo'shilmaydi (hajmni kamaytiradi, chiziq silliqroq). */
export function shouldAppend(points: number[], x: number, y: number, minDist = 1.5): boolean {
  const n = points.length;
  if (n < 2) return true;
  const dx = x - points[n - 2];
  const dy = y - points[n - 1];
  return dx * dx + dy * dy >= minDist * minDist;
}

/** Erkin chiziq uchun silliq SVG yo'li (o'rta nuqtalar orqali kvadratik egri). */
export function freehandPath(points: number[]): string {
  const n = points.length / 2;
  if (n === 0) return "";
  if (n === 1) return `M${points[0]} ${points[1]} l0.01 0`;
  if (n === 2) return `M${points[0]} ${points[1]} L${points[2]} ${points[3]}`;
  let d = `M${points[0]} ${points[1]}`;
  for (let i = 1; i < n - 1; i++) {
    const x = points[i * 2];
    const y = points[i * 2 + 1];
    const mx = (x + points[(i + 1) * 2]) / 2;
    const my = (y + points[(i + 1) * 2 + 1]) / 2;
    d += ` Q${x} ${y} ${mx} ${my}`;
  }
  d += ` L${points[(n - 1) * 2]} ${points[(n - 1) * 2 + 1]}`;
  return d;
}

/** Strelka: boshidan oxirigacha chiziq + uchida ikki qanot. Uzunligi qalinlikka mos. */
export function arrowPath(points: number[], width: number): string {
  if (points.length < 4) return "";
  const [x1, y1] = [points[0], points[1]];
  const [x2, y2] = [points[points.length - 2], points[points.length - 1]];
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.max(18, width * 4);
  const a1 = ang + Math.PI - Math.PI / 7;
  const a2 = ang + Math.PI + Math.PI / 7;
  const h1 = [x2 + len * Math.cos(a1), y2 + len * Math.sin(a1)];
  const h2 = [x2 + len * Math.cos(a2), y2 + len * Math.sin(a2)];
  return `M${x1} ${y1} L${x2} ${y2} M${h1[0]} ${h1[1]} L${x2} ${y2} L${h2[0]} ${h2[1]}`;
}

/** Nuqtadan kesmagacha masofa. */
function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/** O'chirg'ich: nuqta chiziqqa (uning qalinligini hisobga olib) tegsa — true. Strelka faqat asosiy chizig'i bo'yicha. */
export function hitStroke(s: Stroke, x: number, y: number, radius: number): boolean {
  const pts = s.tool === "arrow" && s.points.length >= 4 ? [s.points[0], s.points[1], s.points[s.points.length - 2], s.points[s.points.length - 1]] : s.points;
  const r = radius + s.width / 2;
  if (pts.length === 2) return Math.hypot(x - pts[0], y - pts[1]) <= r;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    if (distToSegment(x, y, pts[i], pts[i + 1], pts[i + 2], pts[i + 3]) <= r) return true;
  }
  return false;
}

/** O'chirg'ich bosilgan nuqtadagi chiziqlarni olib tashlaydi (yangi massiv; o'zgarmasa — o'sha massiv). */
export function eraseAt(strokes: Stroke[], x: number, y: number, radius: number): Stroke[] {
  const next = strokes.filter((s) => !hitStroke(s, x, y, radius));
  return next.length === strokes.length ? strokes : next;
}
