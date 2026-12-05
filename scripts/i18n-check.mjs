// node scripts/i18n-check.mjs — ru/en lug'atlarida uz.json'dagi barcha kalitlar borligini va ortiqcha kalit
// yo'qligini tekshiradi; uz-Cyrl.json dolzarbligini translit.mjs --check tekshiradi (docs/izlan-2.0/09-QISM-8).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "../messages");
const load = (l) => JSON.parse(readFileSync(path.join(DIR, `${l}.json`), "utf8"));
const keys = (o, p = "") =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${p}${k}.`) : [`${p}${k}`]));

const base = new Set(keys(load("uz")));
let bad = 0;
for (const l of ["ru", "en"]) {
  const have = new Set(keys(load(l)));
  const missing = [...base].filter((k) => !have.has(k));
  const extra = [...have].filter((k) => !base.has(k));
  if (missing.length) console.error(`${l}: yo'q kalitlar (${missing.length}):\n  ${missing.join("\n  ")}`);
  if (extra.length) console.error(`${l}: ortiqcha kalitlar (${extra.length}):\n  ${extra.join("\n  ")}`);
  bad += missing.length + extra.length;
}
if (bad) process.exit(1);
console.log(`✓ ${base.size} kalit: ru, en to'liq`);
