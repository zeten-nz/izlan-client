// Izlan 2.0 dizayn tokenlari: src/design/tokens.json → src/design/tokens.css (Tailwind @theme) + kontrast tekshiruvi.
//
//   node scripts/design-tokens.mjs build   — tokens.css ni qayta yozadi
//   node scripts/design-tokens.mjs check   — tokens.css eskirmaganini va har kontrast jufti WCAG chegarasidan o'tishini tekshiradi
//                                            (xato bo'lsa exit 1; CI va prebuild uchun)
//   node scripts/design-tokens.mjs report  — kontrast jadvalini markdown qilib chiqaradi
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src/design/tokens.json");
const OUT = path.join(ROOT, "src/design/tokens.css");
const t = JSON.parse(readFileSync(SRC, "utf8"));

function render() {
  const L = [];
  L.push("/* AVTOMATIK YARATILGAN — qo'lda o'zgartirmang. Manba: src/design/tokens.json, buyruq: npm run tokens:build */");
  // static: barcha o'zgaruvchilar :root da chiqadi (var() bilan oddiy CSS va JS ham ishlatadi), ishlatilmasa ham
  L.push("@theme static {");
  for (const [k, v] of Object.entries(t.color)) L.push(`  --color-${k}: ${v};`);
  L.push("");
  for (const [k, v] of Object.entries(t.radius)) L.push(`  --radius-${k}: ${v};`);
  L.push("");
  for (const [k, v] of Object.entries(t.shadow)) L.push(`  --shadow-${k}: ${v};`);
  L.push("");
  for (const [k, v] of Object.entries(t.text)) {
    L.push(`  --text-${k}: ${v.size};`);
    L.push(`  --text-${k}--line-height: ${v.lineHeight};`);
    L.push(`  --text-${k}--font-weight: ${v.weight};`);
  }
  L.push("");
  L.push(`  --font-v2: "${t.font.v2}", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;`);
  L.push("}");
  // Mavzular (docs/maksimalizm/02-M1): <html data-theme="…"> ostida o'zgaruvchilarni almashtiradi.
  // :root[data-theme] — :root dan kuchliroq; @theme qatlamidan tashqarida, shuning uchun har doim ustun.
  for (const [name, th] of Object.entries(t.themes ?? {})) {
    L.push("");
    L.push(`:root[data-theme="${name}"] {`);
    for (const [k, v] of Object.entries(th.color ?? {})) L.push(`  --color-${k}: ${v};`);
    for (const [k, v] of Object.entries(th.radius ?? {})) L.push(`  --radius-${k}: ${v};`);
    for (const [k, v] of Object.entries(th.shadow ?? {})) L.push(`  --shadow-${k}: ${v};`);
    for (const [k, v] of Object.entries(th.vars ?? {})) L.push(`  --${k}: ${v};`);
    L.push("}");
  }
  return L.join("\n") + "\n";
}

// WCAG 2.x nisbiy yorqinlik va kontrast
function lum(hex) {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
// Har mavzu uchun: asosiy juftliklar (mavzu ranglari bilan) + mavzuning o'z juftliklari
function contrast() {
  const sets = [["std", t.color, t.contrastPairs]];
  for (const [name, th] of Object.entries(t.themes ?? {})) sets.push([name, { ...t.color, ...(th.color ?? {}) }, [...t.contrastPairs, ...(th.contrastPairs ?? [])]]);
  return sets.flatMap(([theme, colors, list]) =>
    list.map(([fg, bg, min]) => {
      const r = ratio(colors[fg], colors[bg]);
      return { theme, fg, bg, min, r, ok: r >= min };
    }),
  );
}

const cmd = process.argv[2] ?? "check";
if (cmd === "build") {
  writeFileSync(OUT, render());
  console.log("yozildi:", path.relative(ROOT, OUT));
} else if (cmd === "report") {
  console.log("| Mavzu | Matn | Fon | Nisbat | Talab | |\n|---|---|---|---|---|---|");
  for (const c of contrast()) console.log(`| ${c.theme} | ${c.fg} | ${c.bg} | ${c.r.toFixed(2)} | ${c.min} | ${c.ok ? "✅" : "❌"} |`);
} else {
  let bad = 0;
  let current = "";
  try {
    current = readFileSync(OUT, "utf8");
  } catch {}
  if (current.replace(/\r\n/g, "\n") !== render()) {
    console.error("tokens.css eskirgan: `npm run tokens:build` ni ishga tushiring.");
    bad++;
  }
  for (const c of contrast().filter((x) => !x.ok)) {
    console.error(`kontrast past [${c.theme}]: ${c.fg} / ${c.bg} = ${c.r.toFixed(2)} (talab ${c.min})`);
    bad++;
  }
  if (bad) process.exit(1);
  console.log(`tokenlar OK (${contrast().length} ta kontrast jufti, mavzular: std${Object.keys(t.themes ?? {}).map((n) => ", " + n).join("")})`);
}
